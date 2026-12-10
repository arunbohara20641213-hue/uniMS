import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments, getFaculty, getTimetable, saveTimetable } from "@/lib/data";
import { getApiUser, hasApiRole, readJsonObject } from "@/lib/api-user";
import { generateWeeklyTimetable, isTimetableDay, isValidTimeRange } from "@/lib/timetable";

export async function POST(req: NextRequest) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin"])) {
    return NextResponse.json({ error: "Only administrators can generate the timetable." }, { status: user ? 403 : 401 });
  }
  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });

  const rawCourseCodes = body.courseCodes;
  const rawRooms = body.rooms;
  if (!Array.isArray(rawCourseCodes) || !rawCourseCodes.every((code): code is string => typeof code === "string")
      || !Array.isArray(rawRooms) || !rawRooms.every((room): room is string => typeof room === "string")) {
    return NextResponse.json({ error: "Course codes and classroom names must be string lists." }, { status: 400 });
  }
  const courseCodes = [...new Set(rawCourseCodes.map((code) => code.trim()))];
  const roomNames = rawRooms.map((room) => room.trim());
  const rooms = roomNames.filter((room, index) =>
    room.length > 0 && roomNames.findIndex((entry) => entry.toLowerCase() === room.toLowerCase()) === index,
  );
  const days = Array.isArray(body.days) && body.days.every(isTimetableDay)
    ? [...new Set(body.days)]
    : [];
  const startTime = typeof body.startTime === "string" ? body.startTime : "";
  const endTime = typeof body.endTime === "string" ? body.endTime : "";
  const durationMinutes = body.durationMinutes;
  const stepMinutes = body.stepMinutes;
  if (courseCodes.length === 0 || courseCodes.length > 20 || courseCodes.some((code) => !code || code.length > 40)
      || rooms.length === 0 || rooms.length > 12 || rooms.some((room) => room.length > 40) || days.length === 0
      || !isValidTimeRange(startTime, endTime)
      || typeof durationMinutes !== "number" || !Number.isInteger(durationMinutes) || durationMinutes < 30 || durationMinutes > 180
      || typeof stepMinutes !== "number" || !Number.isInteger(stepMinutes) || stepMinutes < 15 || stepMinutes > 120) {
    return NextResponse.json({ error: "Provide 1-20 courses, 1-12 rooms, valid weekdays/times, a 30-180 minute class, and a 15-120 minute search step." }, { status: 400 });
  }

  const [courses, faculty, timetable, enrollments] = await Promise.all([
    getCourses(), getFaculty(), getTimetable(), getEnrollments(),
  ]);
  const selectedCourses = courses.filter((course) => courseCodes.includes(course.courseCode));
  if (selectedCourses.length !== courseCodes.length) {
    return NextResponse.json({ error: "One or more selected courses were not found." }, { status: 404 });
  }
  if (selectedCourses.some((course) => !course.instructorId)) {
    return NextResponse.json({ error: "Assign an instructor to every selected course before generation." }, { status: 400 });
  }
  const facultyIds = new Set(faculty.map((member) => member.id));
  if (selectedCourses.some((course) => !facultyIds.has(course.instructorId))) {
    return NextResponse.json({ error: "One or more selected courses have an unknown instructor." }, { status: 404 });
  }
  if (timetable.slots.some((slot) => courseCodes.includes(slot.courseCode))) {
    return NextResponse.json({ error: "Remove existing slots for the selected courses before generating them again." }, { status: 409 });
  }

  const generated = generateWeeklyTimetable({
    courses: selectedCourses,
    availability: timetable.availability,
    existingSlots: timetable.slots,
    enrollments,
    rooms,
    days,
    startTime,
    endTime,
    durationMinutes,
    stepMinutes,
  });
  if (!generated) {
    return NextResponse.json({
      error: "No conflict-free timetable could be generated with the current faculty availability, rooms, and student enrollments.",
    }, { status: 409 });
  }

  const slots = generated.map((candidate) => ({ slotId: randomUUID(), ...candidate }));
  timetable.slots.push(...slots);
  await saveTimetable(timetable);
  return NextResponse.json({ slots }, { status: 201 });
}
