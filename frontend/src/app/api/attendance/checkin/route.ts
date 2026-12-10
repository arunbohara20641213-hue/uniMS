import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments, getStudents } from "@/lib/data";
import { getDatabasePool, isDatabaseConfigured } from "@/lib/database";
import { getRequestUser, hasRole } from "@/lib/request-user";
import { hashQrAttendanceToken, isQrAttendanceToken } from "@/lib/qr-attendance";
import {
  findQrAttendanceSessionByTokenHash,
  recordQrAttendanceCheckin,
} from "@/lib/qr-attendance-store";
import { EnrollmentStatus } from "@/lib/types";

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!hasRole(user, ["Student"])) {
    return NextResponse.json({ error: "Only authenticated students can check in." }, { status: user ? 403 : 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "QR attendance database is not configured." }, { status: 503 });
  }
  if (!user.linkedId) {
    return NextResponse.json({ error: "Your account is not linked to a student record." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "A valid attendance QR token is required." }, { status: 400 });
  }

  const token = (body as Record<string, unknown>).token;
  if (!isQrAttendanceToken(token)) {
    return NextResponse.json({ error: "A valid attendance QR token is required." }, { status: 400 });
  }

  const student = (await getStudents()).find((candidate) => candidate.id === user.linkedId);
  if (!student) return NextResponse.json({ error: "Student record not found." }, { status: 404 });

  const database = getDatabasePool();
  const tokenHash = hashQrAttendanceToken(token);
  const session = await findQrAttendanceSessionByTokenHash(database, tokenHash);
  if (!session) return NextResponse.json({ error: "Invalid attendance QR code." }, { status: 404 });

  const [courses, enrollments] = await Promise.all([getCourses(), getEnrollments()]);
  const course = courses.find((candidate) => candidate.courseCode === session.courseCode);
  const enrollment = enrollments.find((candidate) =>
    candidate.studentId === student.id
    && candidate.courseCode === session.courseCode
    && candidate.status === EnrollmentStatus.Active,
  );
  if (!course || !enrollment) {
    return NextResponse.json({ error: "You are not actively enrolled in this course." }, { status: 403 });
  }

  const result = await recordQrAttendanceCheckin(database, {
    tokenHash,
    enrollmentId: enrollment.enrollmentId,
    studentId: student.id,
  });
  if (result === "expired") {
    return NextResponse.json({ error: "This attendance session has expired or is closed." }, { status: 410 });
  }
  if (result === "invalid") {
    return NextResponse.json({ error: "Invalid attendance QR code." }, { status: 404 });
  }
  if (result === "duplicate") {
    return NextResponse.json({ error: "You have already checked in for this session." }, { status: 409 });
  }
  return NextResponse.json({
    checkedIn: true,
    courseCode: course.courseCode,
    courseTitle: course.title,
    checkedInAt: new Date().toISOString(),
  }, { status: 201 });
}
