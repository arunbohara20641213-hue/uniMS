import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getFaculty, saveFaculty, getDepartments, saveDepartments, getCourses, saveCourses, getTimetable, saveTimetable } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const list = await getFaculty();
  const f = list.find(x => x.id === id);
  if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(f);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const list = await getFaculty();
  const idx = list.findIndex(x => x.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  list[idx] = { ...list[idx], ...body, id };
  await saveFaculty(list);
  return NextResponse.json(list[idx]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(_req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  let list = await getFaculty();
  const f = list.find(x => x.id === id);
  if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const timetable = await getTimetable();
  if (timetable.slots.some((slot) => slot.facultyId === id)) {
    return NextResponse.json({ error: "Remove this faculty member's timetable slots before deleting the record." }, { status: 409 });
  }

  let depts = await getDepartments();
  const dept = depts.find(d => d.name === f.department);
  if (dept) { dept.facultyIds = dept.facultyIds.filter(x => x !== id); await saveDepartments(depts); }

  let courses = await getCourses();
  for (const c of courses) { if (c.instructorId === id) c.instructorId = ""; }
  await saveCourses(courses);
  timetable.availability = timetable.availability.filter((entry) => entry.facultyId !== id);
  await saveTimetable(timetable);

  list = list.filter(x => x.id !== id);
  await saveFaculty(list);
  return NextResponse.json({ success: true });
}
