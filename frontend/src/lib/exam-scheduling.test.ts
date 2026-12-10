import { describe, expect, it } from "vitest";
import {
  getExamConflicts,
  isValidExamDate,
  isValidExamTimeRange,
  validateExamSchedule,
  type ExamScheduleInput,
} from "./exam-scheduling";
import { EnrollmentStatus, type Enrollment, type Exam, type Faculty } from "./types";

const existingExam: Exam = {
  examId: "exam-1",
  courseCode: "BIO101",
  examDate: "2027-01-15",
  startTime: "10:00",
  endTime: "11:00",
  room: "Hall-A",
  invigilatorIds: ["faculty-1"],
  announcement: "Bring your student card.",
  createdByUserId: "admin-1",
  createdAt: "2026-12-01T10:00:00.000Z",
};

const candidate: ExamScheduleInput = {
  courseCode: "BIO102",
  examDate: "2027-01-15",
  startTime: "10:30",
  endTime: "11:30",
  room: "hall-a",
  invigilatorIds: ["faculty-1"],
  announcement: "",
};

const enrollments: Enrollment[] = [
  {
    enrollmentId: "enrollment-1",
    studentId: "student-1",
    courseCode: "BIO101",
    enrollmentDate: "2026-09-01",
    grade: "",
    status: EnrollmentStatus.Active,
  },
  {
    enrollmentId: "enrollment-2",
    studentId: "student-1",
    courseCode: "BIO102",
    enrollmentDate: "2026-09-01",
    grade: "",
    status: EnrollmentStatus.Active,
  },
];

const faculty: Faculty[] = [{
  id: "faculty-1",
  name: "Synthetic Faculty",
  phone: "",
  email: "faculty@example.test",
  address: "",
  dateOfBirth: "",
  employeeId: "EMP-1",
  department: "Biology",
  designation: "Lecturer",
  salary: 0,
  coursesTaught: [],
}];

describe("examination schedule validation", () => {
  it("accepts valid calendar dates and rejects impossible dates and time ranges", () => {
    expect(isValidExamDate("2028-02-29")).toBe(true);
    expect(isValidExamDate("2027-02-29")).toBe(false);
    expect(isValidExamDate("15-01-2027")).toBe(false);
    expect(isValidExamTimeRange("10:00", "11:00")).toBe(true);
    expect(isValidExamTimeRange("11:00", "10:00")).toBe(false);
    expect(isValidExamTimeRange("24:00", "25:00")).toBe(false);
  });

  it("detects room, invigilator, student, and same-course conflicts", () => {
    expect(getExamConflicts(candidate, [existingExam], enrollments).sort()).toEqual([
      "invigilator",
      "room",
      "student",
    ]);
    expect(getExamConflicts({ ...candidate, courseCode: "BIO101" }, [existingExam], enrollments)).toContain("course");
    expect(getExamConflicts({ ...candidate, startTime: "11:00", endTime: "12:00" }, [existingExam], enrollments)).toEqual([]);
    expect(getExamConflicts(candidate, [existingExam], enrollments.map((entry) => (
      entry.courseCode === "BIO101" ? { ...entry, status: EnrollmentStatus.Dropped } : entry
    )))).not.toContain("student");
  });

  it("validates invigilator records and excludes the updated exam from conflict checks", () => {
    expect(validateExamSchedule(candidate, [existingExam], enrollments, faculty)).toContain("The room is already booked at that time.");
    expect(validateExamSchedule(candidate, [existingExam], enrollments, faculty, existingExam.examId)).toEqual([]);
    expect(validateExamSchedule({ ...candidate, invigilatorIds: ["missing-faculty"] }, [], [], faculty))
      .toContain("One or more invigilators were not found.");
  });
});
