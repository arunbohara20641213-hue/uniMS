import QRCode from "qrcode";
import { NextRequest, NextResponse } from "next/server";
import { getCourses, getStudents } from "@/lib/data";
import { getDatabasePool, isDatabaseConfigured } from "@/lib/database";
import { canManageCourse, getRequestUser, hasRole } from "@/lib/request-user";
import { createQrAttendanceToken, hashQrAttendanceToken, isQrSessionId } from "@/lib/qr-attendance";
import {
  closeQrAttendanceSession,
  getQrAttendanceSession,
  listQrAttendanceCheckins,
  rotateQrAttendanceSessionToken,
} from "@/lib/qr-attendance-store";

type RouteContext = { params: Promise<{ sessionId: string }> };

async function getManagedSession(req: NextRequest, sessionId: string) {
  const user = await getRequestUser(req);
  if (!hasRole(user, ["Admin", "Faculty"])) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 }) };
  }
  if (!isQrSessionId(sessionId)) {
    return { response: NextResponse.json({ error: "Invalid attendance session ID." }, { status: 400 }) };
  }
  if (!isDatabaseConfigured()) {
    return { response: NextResponse.json({ error: "QR attendance database is not configured." }, { status: 503 }) };
  }
  const session = await getQrAttendanceSession(getDatabasePool(), sessionId);
  if (!session) return { response: NextResponse.json({ error: "Attendance session not found." }, { status: 404 }) };
  const course = (await getCourses()).find((candidate) => candidate.courseCode === session.courseCode);
  if (!course || !canManageCourse(user, course)) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user, session };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { sessionId } = await params;
  const user = await getRequestUser(req);
  if (!hasRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  if (!isQrSessionId(sessionId)) {
    return NextResponse.json({ error: "Invalid attendance session ID." }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "QR attendance database is not configured." }, { status: 503 });
  }

  const session = await getQrAttendanceSession(getDatabasePool(), sessionId);
  if (!session) return NextResponse.json({ error: "Attendance session not found." }, { status: 404 });
  const course = (await getCourses()).find((candidate) => candidate.courseCode === session.courseCode);
  if (!course || !canManageCourse(user, course)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [checkins, students] = await Promise.all([listQrAttendanceCheckins(getDatabasePool(), sessionId), getStudents()]);
  const studentById = new Map(students.map((student) => [student.id, student]));
  return NextResponse.json({
    session: {
      ...session,
      courseTitle: course.title,
      attendanceRate: session.expectedStudentCount > 0
        ? (session.checkinCount / session.expectedStudentCount) * 100
        : 0,
      expired: session.expiresAt.getTime() <= Date.now(),
    },
    checkins: checkins.map((checkin) => ({
      ...checkin,
      studentName: studentById.get(checkin.studentId)?.name ?? "Unknown student",
    })),
  });
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const { sessionId } = await params;
  const managed = await getManagedSession(req, sessionId);
  if ("response" in managed) return managed.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Choose an action: close or rotate." }, { status: 400 });
  }

  const action = (body as Record<string, unknown>).action;
  if (action === "close") {
    await closeQrAttendanceSession(getDatabasePool(), sessionId);
    const session = await getQrAttendanceSession(getDatabasePool(), sessionId);
    return NextResponse.json({ session });
  }
  if (action === "rotate") {
    const token = createQrAttendanceToken();
    const rotated = await rotateQrAttendanceSessionToken(
      getDatabasePool(),
      sessionId,
      hashQrAttendanceToken(token),
    );
    if (!rotated) {
      return NextResponse.json({ error: "This attendance session has expired or is closed." }, { status: 410 });
    }
    const qrCode = await QRCode.toDataURL(token, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 320,
    });
    return NextResponse.json({ qrCode });
  }
  return NextResponse.json({ error: "Choose an action: close or rotate." }, { status: 400 });
}
