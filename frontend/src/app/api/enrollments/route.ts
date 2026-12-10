import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getEnrollments, saveEnrollments, getStudents, saveStudents, getCourses, saveCourses, generateEnrollmentId, getTimetable } from "@/lib/data";
import { EnrollmentStatus } from "@/lib/types";
import { getTimetableConflicts } from "@/lib/timetable";
import { checkPrerequisiteEligibility } from "@/lib/course-prerequisites";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getEnrollments());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { studentId, courseCode, enrollmentDate } = await req.json();
  const students = await getStudents();
  const courses = await getCourses();
  const s = students.find(x => x.id === studentId);
  const c = courses.find(x => x.courseCode === courseCode);
  if (!s || !c) return NextResponse.json({ error: "Student or course not found" }, { status: 404 });
  if (s.enrolledCourses.includes(courseCode)) return NextResponse.json({ error: "Already enrolled" }, { status: 400 });
  let enrollments = await getEnrollments();
  const eligibility = checkPrerequisiteEligibility(c, studentId, enrollments);
  if (!eligibility.eligible) {
    const requirement = eligibility.rule === "any" ? "at least one" : "all";
    return NextResponse.json({
      error: `Complete ${requirement} prerequisite course(s) before enrolling.`,
      missingPrerequisites: eligibility.missingPrerequisites,
      prerequisiteRule: eligibility.rule,
    }, { status: 409 });
  }
  if (c.enrolledStudents.length >= c.maxCapacity) return NextResponse.json({ error: "Course full" }, { status: 400 });

  const enrollmentId = generateEnrollmentId();
  const enrollment = { enrollmentId, studentId, courseCode, enrollmentDate, grade: "", status: EnrollmentStatus.Active };
  const timetable = await getTimetable();
  const courseSlots = timetable.slots.filter((slot) => slot.courseCode === courseCode);
  for (const slot of courseSlots) {
    const conflicts = getTimetableConflicts(
      slot,
      timetable.slots.filter((scheduled) => scheduled.courseCode !== courseCode),
      [...enrollments, enrollment],
    );
    if (conflicts.includes("students")) {
      return NextResponse.json({ error: "The student has a timetable overlap with another active course." }, { status: 409 });
    }
  }
  enrollments.push(enrollment);

  c.enrolledStudents.push(studentId);
  s.enrolledCourses.push(courseCode);

  await saveEnrollments(enrollments);
  await saveCourses(courses);
  await saveStudents(students);
  return NextResponse.json(enrollment, { status: 201 });
}
