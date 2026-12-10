import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getEnrollments, saveEnrollments, getStudents, saveStudents, getCourses, saveCourses, getTimetable } from "@/lib/data";
import { EnrollmentStatus } from "@/lib/types";
import { getTimetableConflicts } from "@/lib/timetable";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const list = await getEnrollments();
  const e = list.find(x => x.enrollmentId === id);
  if (!e) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(e);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const list = await getEnrollments();
  const idx = list.findIndex(x => x.enrollmentId === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updatedEnrollment = { ...list[idx], ...body, enrollmentId: id };
  if (updatedEnrollment.status === EnrollmentStatus.Active
      && (list[idx].status !== EnrollmentStatus.Active
        || updatedEnrollment.courseCode !== list[idx].courseCode
        || updatedEnrollment.studentId !== list[idx].studentId)) {
    const timetable = await getTimetable();
    const courseSlots = timetable.slots.filter((slot) => slot.courseCode === updatedEnrollment.courseCode);
    for (const slot of courseSlots) {
      const conflicts = getTimetableConflicts(
        slot,
        timetable.slots.filter((scheduled) => scheduled.courseCode !== updatedEnrollment.courseCode),
        [...list.filter((enrollment) => enrollment.enrollmentId !== id), updatedEnrollment],
      );
      if (conflicts.includes("students")) {
        return NextResponse.json({ error: "The student has a timetable overlap with another active course." }, { status: 409 });
      }
    }
  }
  list[idx] = updatedEnrollment;
  await saveEnrollments(list);
  return NextResponse.json(list[idx]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(_req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  let list = await getEnrollments();
  const e = list.find(x => x.enrollmentId === id);
  if (!e) return NextResponse.json({ error: "Not found" }, { status: 404 });

  e.status = EnrollmentStatus.Dropped;
  let students = await getStudents();
  const s = students.find(x => x.id === e.studentId);
  if (s) { s.enrolledCourses = s.enrolledCourses.filter(x => x !== e.courseCode); await saveStudents(students); }
  let courses = await getCourses();
  const c = courses.find(x => x.courseCode === e.courseCode);
  if (c) { c.enrolledStudents = c.enrolledStudents.filter(x => x !== e.studentId); await saveCourses(courses); }

  await saveEnrollments(list);
  return NextResponse.json({ success: true });
}
