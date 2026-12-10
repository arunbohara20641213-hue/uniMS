import { NextRequest, NextResponse } from "next/server";
import { getCourses, getEnrollments, getExams, getFaculty, saveExams } from "@/lib/data";
import { getExamRequestUser, hasExamRole, readExamRequestBody } from "@/lib/exam-request-user";
import { isValidExamDate, validateExamSchedule, type ExamScheduleInput } from "@/lib/exam-scheduling";

type RouteContext = { params: Promise<{ examId: string }> };

export async function PUT(req: NextRequest, { params }: RouteContext) {
  const user = await getExamRequestUser(req);
  if (!hasExamRole(user, ["Admin"])) {
    return NextResponse.json({ error: "Only administrators can update exams." }, { status: user ? 403 : 401 });
  }
  const { examId } = await params;
  const body = await readExamRequestBody(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });

  const exams = await getExams();
  const index = exams.findIndex((exam) => exam.examId === examId);
  if (index < 0) return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  const current = exams[index];
  if (!current) return NextResponse.json({ error: "Exam not found." }, { status: 404 });

  const stringFields = ["courseCode", "examDate", "startTime", "endTime", "room", "announcement"];
  if (stringFields.some((field) => body[field] !== undefined && typeof body[field] !== "string")) {
    return NextResponse.json({ error: "Exam text fields must be strings." }, { status: 400 });
  }
  let invigilatorIds = current.invigilatorIds;
  if (body.invigilatorIds !== undefined) {
    if (!Array.isArray(body.invigilatorIds) || !body.invigilatorIds.every((id) => typeof id === "string")) {
      return NextResponse.json({ error: "Invigilator IDs must be a string list." }, { status: 400 });
    }
    invigilatorIds = body.invigilatorIds.map((id) => id.trim());
    if (invigilatorIds.some((id) => !id) || new Set(invigilatorIds).size !== invigilatorIds.length) {
      return NextResponse.json({ error: "Choose distinct, non-empty invigilator IDs." }, { status: 400 });
    }
  }
  const candidate: ExamScheduleInput = {
    courseCode: typeof body.courseCode === "string" ? body.courseCode.trim() : current.courseCode,
    examDate: typeof body.examDate === "string" ? body.examDate : current.examDate,
    startTime: typeof body.startTime === "string" ? body.startTime : current.startTime,
    endTime: typeof body.endTime === "string" ? body.endTime : current.endTime,
    room: typeof body.room === "string" ? body.room.trim() : current.room,
    invigilatorIds,
    announcement: typeof body.announcement === "string" ? body.announcement.trim() : current.announcement,
  };
  if (candidate.announcement.length > 500) {
    return NextResponse.json({ error: "Announcement must be at most 500 characters." }, { status: 400 });
  }
  if (isValidExamDate(candidate.examDate) && candidate.examDate < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: "Exam date cannot be in the past." }, { status: 400 });
  }

  const [courses, enrollments, faculty] = await Promise.all([getCourses(), getEnrollments(), getFaculty()]);
  if (!courses.some((course) => course.courseCode === candidate.courseCode)) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  const errors = validateExamSchedule(candidate, exams, enrollments, faculty, examId);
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

  const updated = { ...current, ...candidate };
  exams[index] = updated;
  await saveExams(exams);
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const user = await getExamRequestUser(req);
  if (!hasExamRole(user, ["Admin"])) {
    return NextResponse.json({ error: "Only administrators can remove exams." }, { status: user ? 403 : 401 });
  }
  const { examId } = await params;
  const exams = await getExams();
  if (!exams.some((exam) => exam.examId === examId)) {
    return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  }
  await saveExams(exams.filter((exam) => exam.examId !== examId));
  return NextResponse.json({ deleted: true });
}
