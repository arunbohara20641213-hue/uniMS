import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { EnrollmentStatus, type Course, type Enrollment, type Exam, type Faculty } from "@/lib/types";
import { getCourses, getEnrollments, getExams, getFaculty, saveExams } from "@/lib/data";
import { getExamRequestUser, type ExamRequestUser } from "@/lib/exam-request-user";

vi.mock("@/lib/data", () => ({
  getCourses: vi.fn(),
  getEnrollments: vi.fn(),
  getExams: vi.fn(),
  getFaculty: vi.fn(),
  saveExams: vi.fn(),
}));

vi.mock("@/lib/exam-request-user", () => ({
  getExamRequestUser: vi.fn(),
  hasExamRole: (user: ExamRequestUser | null, roles: string[]) => user !== null && roles.includes(user.role),
  readExamRequestBody: async (request: NextRequest) => {
    try {
      const body: unknown = await request.json();
      return typeof body === "object" && body !== null && !Array.isArray(body)
        ? body as Record<string, unknown>
        : null;
    } catch {
      return null;
    }
  },
}));

const course: Course = {
  courseCode: "BIO101",
  title: "Biology",
  credits: 3,
  department: "Science",
  instructorId: "faculty-1",
  maxCapacity: 30,
  enrolledStudents: ["student-1"],
};

const facultyMember: Faculty = {
  id: "faculty-1",
  name: "Synthetic Faculty",
  phone: "",
  email: "faculty@example.test",
  address: "",
  dateOfBirth: "",
  employeeId: "EMP-1",
  department: "Science",
  designation: "Lecturer",
  salary: 0,
  coursesTaught: ["BIO101"],
};

const scheduledExam: Exam = {
  examId: "exam-1",
  courseCode: "BIO101",
  examDate: "2099-01-15",
  startTime: "10:00",
  endTime: "11:00",
  room: "Hall-A",
  invigilatorIds: ["faculty-1"],
  announcement: "",
  createdByUserId: "admin-1",
  createdAt: "2098-12-01T10:00:00.000Z",
};

const activeEnrollment: Enrollment = {
  enrollmentId: "enrollment-1",
  studentId: "student-1",
  courseCode: "BIO101",
  enrollmentDate: "2098-09-01",
  grade: "",
  status: EnrollmentStatus.Active,
};

function request(path: string, method: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

function user(role: ExamRequestUser["role"], linkedId = ""): ExamRequestUser {
  return { id: `${role.toLowerCase()}-1`, name: "Test User", role, linkedId };
}

describe("examination API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCourses).mockResolvedValue([course]);
    vi.mocked(getEnrollments).mockResolvedValue([activeEnrollment]);
    vi.mocked(getExams).mockResolvedValue([]);
    vi.mocked(getFaculty).mockResolvedValue([facultyMember]);
    vi.mocked(getExamRequestUser).mockResolvedValue(null);
  });

  it("limits student results to exams for active enrollments", async () => {
    vi.mocked(getExamRequestUser).mockResolvedValue(user("Student", "student-1"));
    vi.mocked(getExams).mockResolvedValue([
      scheduledExam,
      { ...scheduledExam, examId: "exam-2", courseCode: "CHEM101" },
    ]);

    const response = await GET(request("/api/exams", "GET"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([scheduledExam]);
  });

  it("rejects unauthenticated and non-admin schedule writes", async () => {
    const body = {
      courseCode: "BIO101",
      examDate: "2099-01-15",
      startTime: "09:00",
      endTime: "10:00",
      room: "Hall-B",
      invigilatorIds: ["faculty-1"],
    };
    expect((await POST(request("/api/exams", "POST", body))).status).toBe(401);

    vi.mocked(getExamRequestUser).mockResolvedValue(user("Student", "student-1"));
    expect((await POST(request("/api/exams", "POST", body))).status).toBe(403);
    expect(saveExams).not.toHaveBeenCalled();
  });

  it("persists a valid admin schedule and rejects overlapping schedules", async () => {
    vi.mocked(getExamRequestUser).mockResolvedValue(user("Admin"));
    const body = {
      courseCode: "BIO101",
      examDate: "2099-01-15",
      startTime: "09:00",
      endTime: "10:00",
      room: "Hall-B",
      invigilatorIds: ["faculty-1"],
      announcement: "Bring an ID.",
    };

    const created = await POST(request("/api/exams", "POST", body));
    expect(created.status).toBe(201);
    expect(saveExams).toHaveBeenCalledWith([expect.objectContaining({
      ...body,
      createdByUserId: "admin-1",
    })]);

    vi.mocked(getExams).mockResolvedValue([scheduledExam]);
    const conflict = await POST(request("/api/exams", "POST", {
      ...body,
      startTime: "10:30",
      endTime: "11:30",
      room: "Hall-A",
    }));
    expect(conflict.status).toBe(409);
    expect(saveExams).toHaveBeenCalledTimes(1);
  });
});
