import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getStudents, saveStudents, getEnrollments, saveEnrollments, getCourses, saveCourses, getDepartments, saveDepartments } from "@/lib/data";
import { EnrollmentStatus } from "@/lib/types";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const students = await getStudents();
  const s = students.find(x => x.id === id);
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(s);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const students = await getStudents();
  const idx = students.findIndex(x => x.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  students[idx] = { ...students[idx], ...body, id };
  await saveStudents(students);
  return NextResponse.json(students[idx]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(_req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  let students = await getStudents();
  const s = students.find(x => x.id === id);
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // cascade: remove from department, drop enrollments, remove from courses
  let depts = await getDepartments();
  const dept = depts.find(d => d.name === s.department);
  if (dept) {
    dept.studentIds = dept.studentIds.filter(x => x !== id);
    await saveDepartments(depts);
  }

  let enrollments = await getEnrollments();
  let courses = await getCourses();
  const remaining: typeof enrollments = [];
  for (const e of enrollments) {
    if (e.studentId !== id) { remaining.push(e); continue; }
    const c = courses.find(x => x.courseCode === e.courseCode);
    if (c) { c.enrolledStudents = c.enrolledStudents.filter(x => x !== id); }
  }
  enrollments = remaining;
  await saveEnrollments(enrollments);
  await saveCourses(courses);

  students = students.filter(x => x.id !== id);
  await saveStudents(students);
  return NextResponse.json({ success: true });
}
