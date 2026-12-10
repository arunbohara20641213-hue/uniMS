import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments, getStudents } from "@/lib/data";
import { getDatabasePool, isDatabaseConfigured } from "@/lib/database";
import { getRequestUser, hasRole } from "@/lib/request-user";
import { listStudentQrAttendance } from "@/lib/qr-attendance-store";

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!hasRole(user, ["Student"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "QR attendance database is not configured." }, { status: 503 });
  }
  if (!user.linkedId) {
    return NextResponse.json({ error: "Your account is not linked to a student record." }, { status: 403 });
  }

  const student = (await getStudents()).find((candidate) => candidate.id === user.linkedId);
  if (!student) return NextResponse.json({ error: "Student record not found." }, { status: 404 });

  const enrollments = (await getEnrollments()).filter((enrollment) => enrollment.studentId === student.id);
  const courseCodes = [...new Set(enrollments.map((enrollment) => enrollment.courseCode))];
  const [history, courses] = await Promise.all([
    listStudentQrAttendance(getDatabasePool(), student.id, courseCodes),
    getCourses(),
  ]);
  const courseByCode = new Map(courses.map((course) => [course.courseCode, course]));
  const now = Date.now();
  const items = history.map((session) => {
    const ended = session.closedAt !== null || session.expiresAt.getTime() <= now;
    return {
      ...session,
      courseTitle: courseByCode.get(session.courseCode)?.title ?? session.courseCode,
      status: session.checkedInAt ? "present" : ended ? "absent" : "pending",
    };
  });
  const concluded = items.filter((session) => session.status !== "pending");
  const attended = concluded.filter((session) => session.status === "present").length;

  return NextResponse.json({
    sessions: items,
    summary: {
      totalSessions: concluded.length,
      attended,
      missed: concluded.length - attended,
      percentage: concluded.length > 0 ? (attended / concluded.length) * 100 : 0,
    },
  });
}
