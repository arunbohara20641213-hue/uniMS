import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getCourses, saveCourses } from "@/lib/data";
import { validateCoursePrerequisites } from "@/lib/course-prerequisites";
import type { Course } from "@/lib/types";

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
  const parsed: unknown = await req.json();
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return NextResponse.json({ error: "A valid course object is required." }, { status: 400 });
  }
  const body = parsed as Record<string, unknown>;
  if (
    typeof body.courseCode !== "string"
    || !body.courseCode.trim()
    || body.courseCode.trim().length > 40
    || typeof body.title !== "string"
    || !body.title.trim()
    || typeof body.department !== "string"
    || !body.department.trim()
    || typeof body.credits !== "number"
    || !Number.isFinite(body.credits)
    || body.credits <= 0
    || typeof body.maxCapacity !== "number"
    || !Number.isInteger(body.maxCapacity)
    || body.maxCapacity <= 0
  ) {
    return NextResponse.json({ error: "Provide a course code, title, department, positive credits, and positive capacity." }, { status: 400 });
  }
  const courseCode = body.courseCode.trim();
  const list = await getCourses();
  if (list.find(c => c.courseCode === courseCode))
    return NextResponse.json({ error: "Duplicate code" }, { status: 409 });
  const prerequisiteValidation = validateCoursePrerequisites(
    courseCode,
    body.prerequisites === undefined ? [] : body.prerequisites,
    body.prerequisiteRule,
    list,
  );
  if (prerequisiteValidation.errors.length > 0) {
    return NextResponse.json({
      error: prerequisiteValidation.errors.join(" "),
      errors: prerequisiteValidation.errors,
    }, { status: 400 });
  }
  const c: Course = {
    courseCode,
    title: body.title.trim(),
    credits: body.credits,
    department: body.department.trim(),
    instructorId: typeof body.instructorId === "string" ? body.instructorId : "",
    maxCapacity: body.maxCapacity,
    enrolledStudents: [],
    prerequisites: prerequisiteValidation.prerequisites,
    prerequisiteRule: prerequisiteValidation.rule,
  };
  list.push(c);
  await saveCourses(list);
  return NextResponse.json(c, { status: 201 });
}
