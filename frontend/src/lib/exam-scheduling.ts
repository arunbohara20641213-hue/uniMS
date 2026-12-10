import { EnrollmentStatus, type Enrollment, type Exam, type Faculty } from "./types";

export type ExamScheduleInput = Omit<Exam, "examId" | "createdAt" | "createdByUserId">;

export function isValidExamDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function examTimeToMinutes(value: string): number | null {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function isValidExamTimeRange(startTime: string, endTime: string): boolean {
  const start = examTimeToMinutes(startTime);
  const end = examTimeToMinutes(endTime);
  return start !== null && end !== null && start < end;
}

function intervalsOverlap(first: ExamScheduleInput, second: ExamScheduleInput): boolean {
  if (first.examDate !== second.examDate) return false;
  const firstStart = examTimeToMinutes(first.startTime);
  const firstEnd = examTimeToMinutes(first.endTime);
  const secondStart = examTimeToMinutes(second.startTime);
  const secondEnd = examTimeToMinutes(second.endTime);
  return firstStart !== null && firstEnd !== null && secondStart !== null && secondEnd !== null
    && firstStart < secondEnd && firstEnd > secondStart;
}

export function getExamConflicts(
  candidate: ExamScheduleInput,
  existingExams: Exam[],
  enrollments: Enrollment[],
): string[] {
  const activeStudentsByCourse = new Map<string, Set<string>>();
  for (const enrollment of enrollments) {
    if (enrollment.status !== EnrollmentStatus.Active) continue;
    const students = activeStudentsByCourse.get(enrollment.courseCode) ?? new Set<string>();
    students.add(enrollment.studentId);
    activeStudentsByCourse.set(enrollment.courseCode, students);
  }

  const candidateStudents = activeStudentsByCourse.get(candidate.courseCode) ?? new Set<string>();
  const conflicts = new Set<string>();
  for (const exam of existingExams) {
    if (!intervalsOverlap(candidate, exam)) continue;
    if (exam.courseCode === candidate.courseCode) conflicts.add("course");
    if (exam.room.trim().toLowerCase() === candidate.room.trim().toLowerCase()) conflicts.add("room");
    if (candidate.invigilatorIds.some((id) => exam.invigilatorIds.includes(id))) conflicts.add("invigilator");
    const existingStudents = activeStudentsByCourse.get(exam.courseCode) ?? new Set<string>();
    if ([...candidateStudents].some((studentId) => existingStudents.has(studentId))) conflicts.add("student");
  }
  return [...conflicts];
}

export function validateExamSchedule(
  candidate: ExamScheduleInput,
  exams: Exam[],
  enrollments: Enrollment[],
  faculty: Faculty[],
  excludeExamId?: string,
): string[] {
  const errors: string[] = [];
  if (!candidate.courseCode.trim() || candidate.courseCode.length > 40) errors.push("Choose a valid course.");
  if (!isValidExamDate(candidate.examDate)) errors.push("Enter a valid exam date.");
  if (!isValidExamTimeRange(candidate.startTime, candidate.endTime)) errors.push("Enter a valid start and end time.");
  if (!candidate.room.trim() || candidate.room.trim().length > 40) errors.push("Room must be 1 to 40 characters.");
  if (candidate.invigilatorIds.length === 0 || new Set(candidate.invigilatorIds).size !== candidate.invigilatorIds.length) {
    errors.push("Assign one or more distinct invigilators.");
  }
  const facultyIds = new Set(faculty.map((member) => member.id));
  if (candidate.invigilatorIds.some((id) => !facultyIds.has(id))) errors.push("One or more invigilators were not found.");
  if (errors.length > 0) return errors;

  const relevantExams = exams.filter((exam) => exam.examId !== excludeExamId);
  const conflicts = getExamConflicts(candidate, relevantExams, enrollments);
  if (conflicts.includes("course")) errors.push("This course already has an exam at that time.");
  if (conflicts.includes("room")) errors.push("The room is already booked at that time.");
  if (conflicts.includes("invigilator")) errors.push("An invigilator is already assigned to an exam at that time.");
  if (conflicts.includes("student")) errors.push("Enrolled students have another exam at that time.");
  return errors;
}
