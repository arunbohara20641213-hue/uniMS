import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getStudents, saveStudents } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  const students = await getStudents();
  return NextResponse.json(students);
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const students = await getStudents();
  if (students.find(s => s.id === body.id))
    return NextResponse.json({ error: "Duplicate ID" }, { status: 409 });
  const s = { ...body, enrolledCourses: body.enrolledCourses || [], cgpa: body.cgpa ?? 0 };
  students.push(s);
  await saveStudents(students);
  return NextResponse.json(s, { status: 201 });
}
