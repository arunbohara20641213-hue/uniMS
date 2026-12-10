import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments, getFaculty, getStudents, getTimetable, saveTimetable } from "@/lib/data";
import { getApiUser, hasApiRole, readJsonObject } from "@/lib/api-user";
import { isTimetableDay, isValidTimeRange, getSlotValidationErrors } from "@/lib/timetable";
import { EnrollmentStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin", "Faculty", "Student"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  const [timetable, courses, faculty, enrollments] = await Promise.all([
    getTimetable(), getCourses(), getFaculty(), getEnrollments(),
  ]);
  let visibleSlots = timetable.slots;
  if (user.role === "Faculty") {
    if (!user.linkedId) return NextResponse.json({ error: "Your account is not linked to a faculty record." }, { status: 403 });
    visibleSlots = visibleSlots.filter((slot) => slot.facultyId === user.linkedId);
  } else if (user.role === "Student") {
    if (!user.linkedId) return NextResponse.json({ error: "Your account is not linked to a student record." }, { status: 403 });
    const student = (await getStudents()).find((candidate) => candidate.id === user.linkedId);
    if (!student) return NextResponse.json({ error: "Student record not found." }, { status: 404 });
    const enrolledCourses = new Set(enrollments
      .filter((enrollment) => enrollment.studentId === student.id && enrollment.status === EnrollmentStatus.Active)
      .map((enrollment) => enrollment.courseCode));
    visibleSlots = visibleSlots.filter((slot) => enrolledCourses.has(slot.courseCode));
  }
  const courseByCode = new Map(courses.map((course) => [course.courseCode, course]));
  const facultyById = new Map(faculty.map((member) => [member.id, member]));
  return NextResponse.json(visibleSlots.map((slot) => ({
    ...slot,
    courseTitle: courseByCode.get(slot.courseCode)?.title ?? slot.courseCode,
    instructorName: facultyById.get(slot.facultyId)?.name ?? slot.facultyId,
  })));
}

export async function POST(req: NextRequest) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin"])) {
    return NextResponse.json({ error: "Only administrators can add timetable slots." }, { status: user ? 403 : 401 });
  }
  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });
  const courseCode = typeof body.courseCode === "string" ? body.courseCode.trim() : "";
  const day = body.day;
  const startTime = body.startTime;
  const endTime = body.endTime;
  const room = typeof body.room === "string" ? body.room.trim() : "";
  if (!courseCode || courseCode.length > 40 || !isTimetableDay(day) || typeof startTime !== "string" || typeof endTime !== "string"
      || !isValidTimeRange(startTime, endTime) || !room || room.length > 40) {
    return NextResponse.json({ error: "Provide a course, valid weekday/time range, and classroom (up to 40 characters)." }, { status: 400 });
  }
  const [courses, timetable, enrollments] = await Promise.all([getCourses(), getTimetable(), getEnrollments()]);
  const course = courses.find((candidate) => candidate.courseCode === courseCode);
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  if (!course.instructorId) return NextResponse.json({ error: "Assign an instructor to the course first." }, { status: 400 });
  if (!(await getFaculty()).some((member) => member.id === course.instructorId)) {
    return NextResponse.json({ error: "The course instructor record was not found." }, { status: 404 });
  }

  const candidate = {
    courseCode,
    facultyId: course.instructorId,
    day,
    startTime,
    endTime,
    room,
  };
  const errors = getSlotValidationErrors(candidate, timetable.availability, timetable.slots, enrollments);
  if (errors.length > 0) return NextResponse.json({ error: errors.join(" "), errors }, { status: 409 });

  const slot = { slotId: randomUUID(), ...candidate };
  timetable.slots.push(slot);
  await saveTimetable(timetable);
  return NextResponse.json(slot, { status: 201 });
}
