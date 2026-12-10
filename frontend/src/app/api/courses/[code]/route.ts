import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getCourses, saveCourses, getDepartments, saveDepartments, getEnrollments, saveEnrollments, getStudents, saveStudents, getTimetable } from "@/lib/data";
import { validateCoursePrerequisites } from "@/lib/course-prerequisites";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const list = await getCourses();
  const c = list.find(x => x.courseCode === code);
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(c);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { code } = await params;
  const parsed: unknown = await req.json();
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return NextResponse.json({ error: "A valid course update is required." }, { status: 400 });
  }
  const body = parsed as Record<string, unknown>;
  const list = await getCourses();
  const idx = list.findIndex(x => x.courseCode === code);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const current = list[idx];
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updatesPrerequisites = "prerequisites" in body || "prerequisiteRule" in body;
  let prerequisiteValues: { prerequisites: string[]; rule: "all" | "any" } | null = null;
  if (updatesPrerequisites) {
    const validation = validateCoursePrerequisites(
      code,
      body.prerequisites === undefined ? current.prerequisites ?? [] : body.prerequisites,
      body.prerequisiteRule === undefined ? current.prerequisiteRule ?? "all" : body.prerequisiteRule,
      list,
      code,
    );
    if (validation.errors.length > 0) {
      return NextResponse.json({ error: validation.errors.join(" "), errors: validation.errors }, { status: 400 });
    }
    prerequisiteValues = { prerequisites: validation.prerequisites, rule: validation.rule };
  }
  const updatedCourse = {
    ...current,
    ...body,
    courseCode: code,
    ...(prerequisiteValues
      ? { prerequisites: prerequisiteValues.prerequisites, prerequisiteRule: prerequisiteValues.rule }
      : {}),
  };
  const timetable = await getTimetable();
  if (updatedCourse.instructorId !== current.instructorId
      && timetable.slots.some((slot) => slot.courseCode === code)) {
    return NextResponse.json({ error: "Remove the course's timetable slots before changing its instructor." }, { status: 409 });
  }
  list[idx] = updatedCourse;
  await saveCourses(list);
  return NextResponse.json(list[idx]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const user = await getUser(_req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { code } = await params;
  let list = await getCourses();
  const c = list.find(x => x.courseCode === code);
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const timetable = await getTimetable();
  if (timetable.slots.some((slot) => slot.courseCode === code)) {
    return NextResponse.json({ error: "Remove the course's timetable slots before deleting it." }, { status: 409 });
  }

  let depts = await getDepartments();
  const dept = depts.find(d => d.name === c.department);
  if (dept) { dept.courses = dept.courses.filter(x => x !== code); await saveDepartments(depts); }

  let enrollments = await getEnrollments();
  let students = await getStudents();
  const remaining: typeof enrollments = [];
  for (const e of enrollments) {
    if (e.courseCode !== code) { remaining.push(e); continue; }
    const s = students.find(st => st.id === e.studentId);
    if (s) { s.enrolledCourses = s.enrolledCourses.filter(x => x !== code); }
  }
  enrollments = remaining;
  await saveEnrollments(enrollments);
  await saveStudents(students);

  list = list.filter(x => x.courseCode !== code);
  await saveCourses(list);
  return NextResponse.json({ success: true });
}
