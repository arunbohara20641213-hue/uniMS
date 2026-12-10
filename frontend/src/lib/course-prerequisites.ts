import { EnrollmentStatus, type Course, type Enrollment } from "./types";

export type PrerequisiteRule = "all" | "any";

export interface PrerequisiteValidation {
  errors: string[];
  prerequisites: string[];
  rule: PrerequisiteRule;
}

export function validateCoursePrerequisites(
  courseCode: string,
  prerequisitesInput: unknown,
  ruleInput: unknown,
  courses: Course[],
  excludeCourseCode?: string,
): PrerequisiteValidation {
  const errors: string[] = [];
  const rule = ruleInput === undefined ? "all" : ruleInput;
  if (rule !== "all" && rule !== "any") errors.push("Choose whether all or any prerequisite courses are required.");

  if (!Array.isArray(prerequisitesInput) || !prerequisitesInput.every((code) => typeof code === "string")) {
    return {
      errors: [...errors, "Prerequisites must be a list of course codes."],
      prerequisites: [],
      rule: rule === "any" ? "any" : "all",
    };
  }
  const prerequisites = prerequisitesInput.map((code: string) => code.trim());
  if (prerequisites.some((code) => !code || code.length > 40)) {
    errors.push("Prerequisite course codes must be 1 to 40 characters.");
  }
  if (new Set(prerequisites).size !== prerequisites.length) {
    errors.push("Prerequisite course codes must be distinct.");
  }
  if (prerequisites.includes(courseCode)) errors.push("A course cannot require itself.");

  const otherCourses = courses.filter((course) => course.courseCode !== excludeCourseCode);
  const existingCodes = new Set(otherCourses.map((course) => course.courseCode));
  if (prerequisites.some((code) => !existingCodes.has(code))) {
    errors.push("One or more prerequisite courses do not exist.");
  }

  const dependencyMap = new Map(otherCourses.map((course) => [
    course.courseCode,
    course.prerequisites ?? [],
  ]));
  dependencyMap.set(courseCode, prerequisites);
  const hasCycle = prerequisites.some((prerequisite) => {
    const pending = [prerequisite];
    const visited = new Set<string>();
    while (pending.length > 0) {
      const current = pending.pop();
      if (!current) continue;
      if (current === courseCode) return true;
      if (visited.has(current)) continue;
      visited.add(current);
      pending.push(...(dependencyMap.get(current) ?? []));
    }
    return false;
  });
  if (hasCycle) errors.push("Prerequisite relationships cannot contain a cycle.");

  return {
    errors: [...new Set(errors)],
    prerequisites,
    rule: rule === "any" ? "any" : "all",
  };
}

export function checkPrerequisiteEligibility(
  course: Course,
  studentId: string,
  enrollments: Enrollment[],
): { eligible: boolean; missingPrerequisites: string[]; rule: PrerequisiteRule } {
  const prerequisites = course.prerequisites ?? [];
  const rule = course.prerequisiteRule ?? "all";
  const completedCourses = new Set(enrollments
    .filter((enrollment) =>
      enrollment.studentId === studentId
      && enrollment.status === EnrollmentStatus.Completed,
    )
    .map((enrollment) => enrollment.courseCode));
  const missingPrerequisites = prerequisites.filter((code) => !completedCourses.has(code));
  const eligible = rule === "any"
    ? prerequisites.length === 0 || missingPrerequisites.length < prerequisites.length
    : missingPrerequisites.length === 0;
  return { eligible, missingPrerequisites, rule };
}
