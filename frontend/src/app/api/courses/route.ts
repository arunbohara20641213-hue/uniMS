import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getCourses, saveCourses } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getCourses());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const list = await getCourses();
  if (list.find(c => c.courseCode === body.courseCode))
    return NextResponse.json({ error: "Duplicate code" }, { status: 409 });
  const c = { ...body, instructorId: body.instructorId || "", enrolledStudents: body.enrolledStudents || [] };
  list.push(c);
  await saveCourses(list);
  return NextResponse.json(c, { status: 201 });
}
