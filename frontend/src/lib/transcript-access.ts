import type { NextRequest } from "next/server";
import { getCourses, getEnrollments, getGradeBooks, getStudents } from "./data";
import { canAccessTranscript, getTranscriptRequestUser } from "./transcript-request-user";
import { buildAcademicTranscript, type AcademicTranscript } from "./transcript";

export type TranscriptLookup =
  | { ok: true; transcript: AcademicTranscript }
  | { ok: false; status: 401 | 403 | 404; error: string };

export async function getAuthorizedTranscript(
  req: NextRequest,
  studentId: string,
): Promise<TranscriptLookup> {
  const user = await getTranscriptRequestUser(req);
  if (!user) return { ok: false, status: 401, error: "Authentication required." };
  if (!canAccessTranscript(user, studentId)) {
    return { ok: false, status: 403, error: "You cannot access this transcript." };
  }

  const [students, enrollments, courses, gradeBooks] = await Promise.all([
    getStudents(),
    getEnrollments(),
    getCourses(),
    getGradeBooks(),
  ]);
  const student = students.find((record) => record.id === studentId);
  if (!student) return { ok: false, status: 404, error: "Student record not found." };
  return {
    ok: true,
    transcript: buildAcademicTranscript(student, enrollments, courses, gradeBooks),
  };
}
