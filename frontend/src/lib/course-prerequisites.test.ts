import { describe, expect, it } from "vitest";
import {
  checkPrerequisiteEligibility,
  validateCoursePrerequisites,
} from "./course-prerequisites";
import { EnrollmentStatus, type Course, type Enrollment } from "./types";

const courses: Course[] = [
  { courseCode: "CS101", title: "Intro", credits: 3, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [] },
  { courseCode: "CS201", title: "Data Structures", credits: 3, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [], prerequisites: ["CS101"] },
  { courseCode: "CS301", title: "Advanced", credits: 3, department: "CS", instructorId: "", maxCapacity: 30, enrolledStudents: [] },
];

const completed: Enrollment[] = [
  { enrollmentId: "done-1", studentId: "student-1", courseCode: "CS101", enrollmentDate: "2026-01-01", grade: "A", status: EnrollmentStatus.Completed },
  { enrollmentId: "dropped", studentId: "student-1", courseCode: "CS201", enrollmentDate: "2026-01-01", grade: "", status: EnrollmentStatus.Dropped },
  { enrollmentId: "other-student", studentId: "student-2", courseCode: "CS301", enrollmentDate: "2026-01-01", grade: "A", status: EnrollmentStatus.Completed },
];

describe("course prerequisite validation", () => {
  it("normalizes valid prerequisite lists and supports both all and any rules", () => {
    expect(validateCoursePrerequisites("CS301", [" CS101 ", "CS201"], "all", courses))
      .toEqual({ errors: [], prerequisites: ["CS101", "CS201"], rule: "all" });
    expect(validateCoursePrerequisites("CS301", ["CS101", "CS201"], "any", courses).rule).toBe("any");
  });

  it("rejects self, missing, duplicate, malformed, and circular prerequisites", () => {
    expect(validateCoursePrerequisites("CS301", ["CS301", "UNKNOWN", "CS101", "CS101"], "all", courses).errors)
      .toEqual(expect.arrayContaining([
        "A course cannot require itself.",
        "One or more prerequisite courses do not exist.",
        "Prerequisite course codes must be distinct.",
      ]));
    expect(validateCoursePrerequisites("CS101", ["CS201"], "all", courses).errors)
      .toContain("Prerequisite relationships cannot contain a cycle.");
    expect(validateCoursePrerequisites("CS301", "CS101", "all", courses).errors)
      .toContain("Prerequisites must be a list of course codes.");
  });

  it("checks all/any rules against the student's completed enrollments only", () => {
    const allRule: Course = { ...courses[2]!, prerequisites: ["CS101", "CS201"], prerequisiteRule: "all" };
    const anyRule: Course = { ...allRule, prerequisiteRule: "any" };
    expect(checkPrerequisiteEligibility(allRule, "student-1", completed))
      .toMatchObject({ eligible: false, missingPrerequisites: ["CS201"], rule: "all" });
    expect(checkPrerequisiteEligibility(anyRule, "student-1", completed))
      .toMatchObject({ eligible: true, missingPrerequisites: ["CS201"], rule: "any" });
    expect(checkPrerequisiteEligibility(anyRule, "student-2", completed).eligible).toBe(false);
    expect(checkPrerequisiteEligibility({ ...allRule, prerequisites: [] }, "student-1", completed).eligible).toBe(true);
  });
});
