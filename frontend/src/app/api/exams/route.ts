import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments, getExams, getFaculty, saveExams } from "@/lib/data";
import { getExamRequestUser, hasExamRole, readExamRequestBody } from "@/lib/exam-request-user";
import { isValidExamDate, validateExamSchedule, type ExamScheduleInput } from "@/lib/exam-scheduling";
import { EnrollmentStatus } from "@/lib/types";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export async function GET(req: NextRequest) {
  const user = await getExamRequestUser(req);
  if (!hasExamRole(user, ["Admin", "Faculty", "Student"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }

  const [exams, courses, enrollments] = await Promise.all([getExams(), getCourses(), getEnrollments()]);
  if (user.role === "Admin") return NextResponse.json(exams);

  const linkedId = user.linkedId;
  if (!linkedId) {
    return NextResponse.json({
      error: user.role === "Faculty"
        ? "Your account is not linked to a faculty record."
        : "Your account is not linked to a student record.",
    }, { status: 403 });
  }
  const visibleCourses = user.role === "Faculty"
    ? new Set(courses.filter((course) => course.instructorId === linkedId).map((course) => course.courseCode))
    : new Set(enrollments
      .filter((enrollment) => enrollment.studentId === linkedId && enrollment.status === EnrollmentStatus.Active)
      .map((enrollment) => enrollment.courseCode));
  const visibleExams = exams.filter((exam) =>
    visibleCourses.has(exam.courseCode)
    || (user.role === "Faculty" && exam.invigilatorIds.includes(linkedId)),
  );
  return NextResponse.json(visibleExams);
}

export async function POST(req: NextRequest) {
  const user = await getExamRequestUser(req);
  if (!hasExamRole(user, ["Admin"])) {
    return NextResponse.json({ error: "Only administrators can schedule exams." }, { status: user ? 403 : 401 });
  }

  const body = await readExamRequestBody(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });
  const courseCode = typeof body.courseCode === "string" ? body.courseCode.trim() : "";
  const examDate = typeof body.examDate === "string" ? body.examDate : "";
  const startTime = typeof body.startTime === "string" ? body.startTime : "";
  const endTime = typeof body.endTime === "string" ? body.endTime : "";
  const room = typeof body.room === "string" ? body.room.trim() : "";
  const announcement = typeof body.announcement === "string" ? body.announcement.trim() : "";
  if (
    !isStringArray(body.invigilatorIds)
    || (body.announcement !== undefined && typeof body.announcement !== "string")
    || announcement.length > 500
  ) {
    return NextResponse.json({ error: "Provide invigilator IDs and an announcement of at most 500 characters." }, { status: 400 });
  }
  const invigilatorIds = body.invigilatorIds.map((id) => id.trim());
  if (invigilatorIds.some((id) => !id) || new Set(invigilatorIds).size !== invigilatorIds.length) {
    return NextResponse.json({ error: "Choose distinct, non-empty invigilator IDs." }, { status: 400 });
  }
  const candidate: ExamScheduleInput = {
    courseCode,
    examDate,
    startTime,
    endTime,
    room,
    invigilatorIds,
    announcement,
  };
  if (isValidExamDate(examDate) && examDate < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: "Exam date cannot be in the past." }, { status: 400 });
  }

  const [courses, exams, enrollments, faculty] = await Promise.all([
    getCourses(), getExams(), getEnrollments(), getFaculty(),
  ]);
  if (!courses.some((course) => course.courseCode === courseCode)) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  const errors = validateExamSchedule(candidate, exams, enrollments, faculty);
  if (errors.length > 0) {
    const invalidInput = errors.some((error) =>
      error === "Choose a valid course."
      || error === "Enter a valid exam date."
      || error === "Enter a valid start and end time."
      || error.startsWith("Room must")
      || error === "Assign one or more distinct invigilators."
      || error === "One or more invigilators were not found.",
    );
    return NextResponse.json({ error: errors.join(" "), errors }, { status: invalidInput ? 400 : 409 });
  }

  const exam = {
    examId: randomUUID(),
    ...candidate,
    createdByUserId: user.id,
    createdAt: new Date().toISOString(),
  };
  exams.push(exam);
  await saveExams(exams);
  return NextResponse.json(exam, { status: 201 });
}
