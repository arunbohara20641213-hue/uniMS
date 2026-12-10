import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { generateEnrollmentId, getCourses, getEnrollments, getStudents, getTimetable, saveEnrollments } from "@/lib/data";
import { verifyToken } from "@/lib/auth";
import { EnrollmentStatus, type Course, type Enrollment, type Student } from "@/lib/types";

vi.mock("@/lib/data", () => ({
  getCourses: vi.fn(),
  getEnrollments: vi.fn(),
  getStudents: vi.fn(),
  getTimetable: vi.fn(),
  saveCourses: vi.fn(),
  saveEnrollments: vi.fn(),
  saveStudents: vi.fn(),
  generateEnrollmentId: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  verifyToken: vi.fn(),
  requireRole: (user: { role: string } | null, roles: string[]) => user !== null && roles.includes(user.role),
}));

const student: Student = {
  id: "student-1",
  name: "Test Student",
  phone: "",
  email: "",
  address: "",
  dateOfBirth: "",
  rollNumber: "R1",
  department: "CS",
  semester: 2,
  cgpa: 0,
  enrolledCourses: [],
};

const targetCourse: Course = {
  courseCode: "CS301",
  title: "Advanced Computing",
  credits: 3,
  department: "CS",
  instructorId: "",
  maxCapacity: 30,
  enrolledStudents: [],
  prerequisites: ["CS101", "CS201"],
  prerequisiteRule: "all",
};

const previousEnrollments: Enrollment[] = [
  { enrollmentId: "completed-1", studentId: "student-1", courseCode: "CS101", enrollmentDate: "2026-01-01", grade: "A", status: EnrollmentStatus.Completed },
  { enrollmentId: "dropped-1", studentId: "student-1", courseCode: "CS201", enrollmentDate: "2026-01-01", grade: "", status: EnrollmentStatus.Dropped },
  { enrollmentId: "another-student", studentId: "student-2", courseCode: "CS201", enrollmentDate: "2026-01-01", grade: "A", status: EnrollmentStatus.Completed },
];

function request(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/enrollments", {
    method: "POST",
    headers: { Cookie: "session=test", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("enrollment prerequisite enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockResolvedValue({ id: "admin-1", name: "Admin", role: "Admin", exp: 9999999999 });
    vi.mocked(getStudents).mockResolvedValue([{ ...student, enrolledCourses: [] }]);
    vi.mocked(getCourses).mockResolvedValue([{ ...targetCourse, enrolledStudents: [] }]);
    vi.mocked(getEnrollments).mockResolvedValue(previousEnrollments.map((enrollment) => ({ ...enrollment })));
    vi.mocked(getTimetable).mockResolvedValue({ availability: [], slots: [] });
    vi.mocked(generateEnrollmentId).mockReturnValue("new-enrollment");
  });

  it("rejects incomplete prerequisites using saved completed enrollment records", async () => {
    const response = await POST(request({
      studentId: "student-1",
      courseCode: "CS301",
      enrollmentDate: "2026-12-10",
      completedCourses: ["CS101", "CS201"],
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      missingPrerequisites: ["CS201"],
      prerequisiteRule: "all",
    });
    expect(saveEnrollments).not.toHaveBeenCalled();
  });

  it("allows an any-prerequisite rule when one course is completed", async () => {
    vi.mocked(getCourses).mockResolvedValue([{ ...targetCourse, prerequisiteRule: "any" }]);
    const response = await POST(request({
      studentId: "student-1",
      courseCode: "CS301",
      enrollmentDate: "2026-12-10",
    }));

    expect(response.status).toBe(201);
    expect(saveEnrollments).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ studentId: "student-1", courseCode: "CS301" }),
    ]));
  });
});
