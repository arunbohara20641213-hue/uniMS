import { randomUUID } from "node:crypto";
import QRCode from "qrcode";
import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments } from "@/lib/data";
import { getDatabasePool, isDatabaseConfigured } from "@/lib/database";
import { canManageCourse, getRequestUser, hasRole } from "@/lib/request-user";
import {
  createQrAttendanceToken,
  hashQrAttendanceToken,
  parseQrSessionDuration,
} from "@/lib/qr-attendance";
import { createQrAttendanceSession, listQrAttendanceSessions } from "@/lib/qr-attendance-store";
import { EnrollmentStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!hasRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "QR attendance database is not configured." }, { status: 503 });
  }

  const courses = await getCourses();
  const manageableCourses = courses.filter((course) => canManageCourse(user, course));
  const sessions = await listQrAttendanceSessions(
    getDatabasePool(),
    manageableCourses.map((course) => course.courseCode),
  );
  const courseByCode = new Map(manageableCourses.map((course) => [course.courseCode, course]));

  return NextResponse.json(sessions.map((session) => ({
    ...session,
    courseTitle: courseByCode.get(session.courseCode)?.title ?? session.courseCode,
    attendanceRate: session.expectedStudentCount > 0
      ? (session.checkinCount / session.expectedStudentCount) * 100
      : 0,
    expired: session.expiresAt.getTime() <= Date.now(),
  })));
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!hasRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "QR attendance database is not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "A course code is required." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const courseCode = typeof input.courseCode === "string" ? input.courseCode.trim() : "";
  const durationMinutes = parseQrSessionDuration(input.durationMinutes);
  if (!courseCode || courseCode.length > 40 || durationMinutes === null) {
    return NextResponse.json({
      error: `Provide a course code and a session duration from 1 to 30 minutes.`,
    }, { status: 400 });
  }

  const course = (await getCourses()).find((candidate) => candidate.courseCode === courseCode);
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  if (!canManageCourse(user, course)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const token = createQrAttendanceToken();
  const activeEnrollmentCount = (await getEnrollments()).filter(
    (enrollment) => enrollment.courseCode === courseCode && enrollment.status === EnrollmentStatus.Active,
  ).length;
  const session = await createQrAttendanceSession(getDatabasePool(), {
    sessionId: randomUUID(),
    courseCode,
    createdByUserId: user.id,
    tokenHash: hashQrAttendanceToken(token),
    expectedStudentCount: activeEnrollmentCount,
    durationMinutes,
  });
  const qrCode = await QRCode.toDataURL(token, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 320,
  });

  return NextResponse.json({ session, courseTitle: course.title, qrCode }, { status: 201 });
}
