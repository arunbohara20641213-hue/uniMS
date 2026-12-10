import {
  EnrollmentStatus,
  type Course,
  type Enrollment,
  type GradeBook,
  type FinalGrade,
  type Student,
} from "./types";
import { calculateGpaPoints, calculateLetterGrade } from "./grade-rules";

export interface TranscriptEntry {
  enrollmentId: string;
  term: string;
  enrollmentDate: string;
  courseCode: string;
  courseTitle: string;
  credits: number;
  letterGrade: string | null;
  percentage: number | null;
  gpaPoints: number | null;
  status: "Final" | "In Progress" | "Dropped" | "Review Required";
}

export interface TranscriptTerm {
  name: string;
  entries: TranscriptEntry[];
  gpa: number | null;
  earnedCredits: number;
}

export interface AcademicTranscript {
  student: Pick<Student, "id" | "name" | "rollNumber" | "department" | "semester">;
  terms: TranscriptTerm[];
  cumulativeGpa: number | null;
  earnedCredits: number;
  unverifiedRecordCount: number;
  generatedAt: string;
}

function getAcademicTerm(value: string): { name: string; key: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return { name: "Undated", key: "9999-9" };
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return { name: "Undated", key: "9999-9" };
  }
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const season = month <= 5 ? "Spring" : month <= 7 ? "Summer" : "Fall";
  const order = season === "Spring" ? 1 : season === "Summer" ? 2 : 3;
  return { name: `${season} ${year}`, key: `${year}-${order}` };
}

function validFinalGrade(
  gradeBook: GradeBook | undefined,
): gradeBook is GradeBook & { finalized: true; finalGrade: FinalGrade } {
  const grade = gradeBook?.finalGrade;
  return gradeBook?.finalized === true
    && grade !== null
    && grade !== undefined
    && /^[A-F][+-]?$/.test(grade.letterGrade)
    && Number.isFinite(grade.gpaPoints)
    && grade.gpaPoints >= 0
    && grade.gpaPoints <= 4
    && Number.isFinite(grade.percentage)
    && grade.percentage >= 0
    && grade.percentage <= 100
    && Math.abs(grade.gpaPoints - calculateGpaPoints(grade.percentage)) < 0.000001
    && grade.letterGrade === calculateLetterGrade(grade.gpaPoints);
}

export function buildAcademicTranscript(
  student: Student,
  enrollments: Enrollment[],
  courses: Course[],
  gradeBooks: GradeBook[],
  generatedAt = new Date().toISOString(),
): AcademicTranscript {
  const courseByCode = new Map(courses.map((course) => [course.courseCode, course]));
  const gradeBooksByEnrollment = new Map<string, GradeBook[]>();
  for (const gradeBook of gradeBooks) {
    const records = gradeBooksByEnrollment.get(gradeBook.enrollmentId) ?? [];
    records.push(gradeBook);
    gradeBooksByEnrollment.set(gradeBook.enrollmentId, records);
  }

  let unverifiedRecordCount = 0;
  const entries = enrollments
    .filter((enrollment) => enrollment.studentId === student.id)
    .map((enrollment): TranscriptEntry => {
      const { name: term } = getAcademicTerm(enrollment.enrollmentDate);
      const course = courseByCode.get(enrollment.courseCode);
      const gradeRecords = gradeBooksByEnrollment.get(enrollment.enrollmentId) ?? [];
      const gradeBook = gradeRecords.length === 1 ? gradeRecords[0] : undefined;
      const verifiedGradeBook = validFinalGrade(gradeBook) ? gradeBook : undefined;
      const isDropped = enrollment.status === EnrollmentStatus.Dropped;
      const finalGrade = verifiedGradeBook?.finalGrade ?? null;
      const recordedGrade = !isDropped ? finalGrade : null;
      const validCredits = course !== undefined && Number.isFinite(course.credits) && course.credits > 0;
      const reviewRequired = !course || !validCredits || gradeRecords.length > 1
        || (gradeBook?.finalized === true && verifiedGradeBook === undefined);

      if (reviewRequired) unverifiedRecordCount += 1;
      return {
        enrollmentId: enrollment.enrollmentId,
        term,
        enrollmentDate: enrollment.enrollmentDate,
        courseCode: enrollment.courseCode,
        courseTitle: course?.title || "Course record unavailable",
        credits: validCredits ? course.credits : 0,
        letterGrade: recordedGrade?.letterGrade ?? null,
        percentage: recordedGrade?.percentage ?? null,
        gpaPoints: recordedGrade && validCredits ? recordedGrade.gpaPoints : null,
        status: isDropped ? "Dropped" : reviewRequired ? "Review Required" : recordedGrade ? "Final" : "In Progress",
      };
    })
    .sort((first, second) =>
      first.enrollmentDate.localeCompare(second.enrollmentDate)
      || first.courseCode.localeCompare(second.courseCode),
    );

  const grouped = new Map<string, { key: string; entries: TranscriptEntry[] }>();
  for (const entry of entries) {
    const term = getAcademicTerm(entry.enrollmentDate);
    const group = grouped.get(entry.term) ?? { key: term.key, entries: [] };
    group.entries.push(entry);
    grouped.set(entry.term, group);
  }

  const terms = [...grouped.entries()]
    .sort((first, second) => first[1].key.localeCompare(second[1].key))
    .map(([name, group]): TranscriptTerm => {
      const finalEntries = group.entries.filter((entry) => entry.status === "Final" && entry.gpaPoints !== null);
      const credits = finalEntries.reduce((total, entry) => total + entry.credits, 0);
      const weightedPoints = finalEntries.reduce((total, entry) => total + entry.gpaPoints! * entry.credits, 0);
      return {
        name,
        entries: group.entries,
        gpa: credits > 0 ? weightedPoints / credits : null,
        earnedCredits: credits,
      };
    });

  const earnedCredits = terms.reduce((total, term) => total + term.earnedCredits, 0);
  const cumulativePoints = terms.reduce((total, term) =>
    total + term.entries.reduce((termTotal, entry) =>
      termTotal + (entry.status === "Final" && entry.gpaPoints !== null ? entry.gpaPoints * entry.credits : 0), 0),
  0);

  return {
    student: {
      id: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      department: student.department,
      semester: student.semester,
    },
    terms,
    cumulativeGpa: earnedCredits > 0 ? cumulativePoints / earnedCredits : null,
    earnedCredits,
    unverifiedRecordCount,
    generatedAt,
  };
}
