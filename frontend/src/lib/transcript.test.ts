import { describe, expect, it } from "vitest";
import { buildAcademicTranscript } from "./transcript";
import { generateTranscriptPdf } from "./transcript-pdf";
import { calculateGpaPoints, calculateLetterGrade } from "./grade-rules";
import { EnrollmentStatus, type Course, type Enrollment, type GradeBook, type Student } from "./types";

const student: Student = {
  id: "student-1",
  name: "Ana (Lopez)",
  phone: "",
  email: "ana@example.test",
  address: "",
  dateOfBirth: "",
  rollNumber: "ROLL-1",
  department: "Computer Science",
  semester: 5,
  cgpa: 0.1,
  enrolledCourses: ["CS101", "CS102", "CS103", "CS104"],
};

const courses: Course[] = [
  { courseCode: "CS101", title: "Foundations", credits: 3, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [] },
  { courseCode: "CS102", title: "Algorithms", credits: 4, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [] },
  { courseCode: "CS103", title: "Databases", credits: 3, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [] },
  { courseCode: "CS104", title: "Networks", credits: 3, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [] },
];

const enrollments: Enrollment[] = [
  { enrollmentId: "enrollment-1", studentId: "student-1", courseCode: "CS101", enrollmentDate: "2026-03-02", grade: "F", status: EnrollmentStatus.Active },
  { enrollmentId: "enrollment-2", studentId: "student-1", courseCode: "CS102", enrollmentDate: "2026-05-01", grade: "", status: EnrollmentStatus.Completed },
  { enrollmentId: "enrollment-3", studentId: "student-1", courseCode: "CS103", enrollmentDate: "2026-09-10", grade: "A", status: EnrollmentStatus.Dropped },
  { enrollmentId: "enrollment-4", studentId: "student-1", courseCode: "CS104", enrollmentDate: "2026-09-11", grade: "", status: EnrollmentStatus.Active },
  { enrollmentId: "other-student", studentId: "student-2", courseCode: "CS101", enrollmentDate: "2026-03-02", grade: "", status: EnrollmentStatus.Completed },
];

const gradeBooks: GradeBook[] = [
  { enrollmentId: "enrollment-1", components: [], finalized: true, finalGrade: { letterGrade: "B", gpaPoints: 3, percentage: 85 } },
  { enrollmentId: "enrollment-2", components: [], finalized: true, finalGrade: { letterGrade: "A", gpaPoints: 4, percentage: 95 } },
  { enrollmentId: "enrollment-3", components: [], finalized: true, finalGrade: { letterGrade: "A", gpaPoints: 4, percentage: 99 } },
];

describe("academic transcript calculations", () => {
  it("uses the application's existing percentage and GPA grade thresholds", () => {
    expect(calculateGpaPoints(95)).toBe(4);
    expect(calculateGpaPoints(85)).toBe(3);
    expect(calculateGpaPoints(59)).toBe(0);
    expect(calculateLetterGrade(3.7)).toBe("A-");
    expect(calculateLetterGrade(0)).toBe("F");
  });

  it("uses only finalized, non-dropped grades and computes credit-weighted term and cumulative GPA", () => {
    const transcript = buildAcademicTranscript(student, enrollments, courses, gradeBooks, "2026-12-10T00:00:00.000Z");

    expect(transcript.terms.map((term) => term.name)).toEqual(["Spring 2026", "Fall 2026"]);
    expect(transcript.terms[0]?.gpa).toBeCloseTo((3 * 3 + 4 * 4) / 7);
    expect(transcript.cumulativeGpa).toBeCloseTo((3 * 3 + 4 * 4) / 7);
    expect(transcript.earnedCredits).toBe(7);
    expect(transcript.terms[1]?.entries.map((entry) => entry.status)).toEqual(["Dropped", "In Progress"]);
    expect(transcript.student).not.toHaveProperty("cgpa");
  });

  it("marks invalid finalized grades and missing courses for review without counting them", () => {
    const invalidEnrollment: Enrollment = {
      enrollmentId: "invalid-grade",
      studentId: student.id,
      courseCode: "CS101",
      enrollmentDate: "2026-06-01",
      grade: "A",
      status: EnrollmentStatus.Completed,
    };
    const orphanEnrollment: Enrollment = {
      ...invalidEnrollment,
      enrollmentId: "missing-course",
      courseCode: "MISSING",
    };
    const inconsistentEnrollment: Enrollment = {
      ...invalidEnrollment,
      enrollmentId: "inconsistent-grade",
      courseCode: "CS102",
      enrollmentDate: "2026-07-01",
    };
    const transcript = buildAcademicTranscript(
      student,
      [invalidEnrollment, orphanEnrollment, inconsistentEnrollment],
      courses,
      [
        { enrollmentId: "invalid-grade", components: [], finalized: true, finalGrade: { letterGrade: "Z", gpaPoints: 4, percentage: 100 } },
        { enrollmentId: "inconsistent-grade", components: [], finalized: true, finalGrade: { letterGrade: "A-", gpaPoints: 3.7, percentage: 80 } },
      ],
    );

    expect(transcript.unverifiedRecordCount).toBe(3);
    expect(transcript.earnedCredits).toBe(0);
    expect(transcript.cumulativeGpa).toBeNull();
    expect(transcript.terms.flatMap((term) => term.entries.map((entry) => entry.status)))
      .toEqual(["Review Required", "Review Required", "Review Required"]);
  });

  it("returns an empty GPA rather than a divide-by-zero result when no academic history exists", () => {
    const transcript = buildAcademicTranscript(student, [], courses, []);
    expect(transcript.terms).toEqual([]);
    expect(transcript.cumulativeGpa).toBeNull();
    expect(transcript.earnedCredits).toBe(0);
  });
});

describe("transcript PDF generation", () => {
  it("generates a valid PDF structure and escapes student text", () => {
    const transcript = buildAcademicTranscript(student, enrollments, courses, gradeBooks, "2026-12-10T00:00:00.000Z");
    const pdf = generateTranscriptPdf(transcript);
    const text = pdf.toString("ascii");

    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("Student: Ana \\(Lopez\\)");
    expect(text).toContain("Cumulative GPA: 3.57");
    expect(text).toContain("Foundations");
    expect(text).toContain("%%EOF");

    const startXref = Number(text.match(/startxref\n(\d+)/)?.[1]);
    expect(text.slice(startXref, startXref + 4)).toBe("xref");
    const objectOffsets = [...text.matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    objectOffsets.forEach((offset, index) => {
      expect(text.slice(offset)).toMatch(new RegExp(`^${index + 1} 0 obj\\n`));
    });
  });

  it("splits long transcripts across multiple PDF pages", () => {
    const longTranscript = buildAcademicTranscript(
      student,
      Array.from({ length: 60 }, (_, index) => ({
        ...enrollments[0]!,
        enrollmentId: `long-${index}`,
        enrollmentDate: "2026-03-02",
      })),
      courses,
      Array.from({ length: 60 }, (_, index) => ({
        ...gradeBooks[0]!,
        enrollmentId: `long-${index}`,
      })),
    );

    expect(generateTranscriptPdf(longTranscript).toString("ascii")).toContain("/Count 2");
  });
});
