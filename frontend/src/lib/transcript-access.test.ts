import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { getAuthorizedTranscript } from "./transcript-access";
import { getCourses, getEnrollments, getGradeBooks, getStudents } from "./data";
import { getTranscriptRequestUser, type TranscriptRequestUser } from "./transcript-request-user";
import { EnrollmentStatus, type Course, type Enrollment, type GradeBook, type Student } from "./types";

vi.mock("./data", () => ({
  getCourses: vi.fn(),
  getEnrollments: vi.fn(),
  getGradeBooks: vi.fn(),
  getStudents: vi.fn(),
}));

vi.mock("./transcript-request-user", () => ({
  getTranscriptRequestUser: vi.fn(),
  canAccessTranscript: (user: TranscriptRequestUser | null, studentId: string) => user !== null && (
    user.role === "Admin" || (user.role === "Student" && user.linkedId === studentId)
  ),
}));

const student: Student = {
  id: "student-1",
  name: "Test Student",
  phone: "",
  email: "private@example.test",
  address: "private address",
  dateOfBirth: "2000-01-01",
  rollNumber: "ROLL-1",
  department: "Computer Science",
  semester: 4,
  cgpa: 3.9,
  enrolledCourses: ["CS101"],
};

const course: Course = {
  courseCode: "CS101",
  title: "Foundations",
  credits: 3,
  department: "Computer Science",
  instructorId: "faculty-1",
  maxCapacity: 30,
  enrolledStudents: ["student-1"],
};

const enrollment: Enrollment = {
  enrollmentId: "enrollment-1",
  studentId: "student-1",
  courseCode: "CS101",
  enrollmentDate: "2026-03-01",
  grade: "",
  status: EnrollmentStatus.Completed,
};

const gradeBook: GradeBook = {
  enrollmentId: "enrollment-1",
  components: [],
  finalized: true,
  finalGrade: { letterGrade: "A", gpaPoints: 4, percentage: 95 },
};

function request(): NextRequest {
  return new NextRequest("http://localhost/api/transcripts/student-1");
}

function user(role: TranscriptRequestUser["role"], linkedId = ""): TranscriptRequestUser {
  return { id: "user-1", name: "Viewer", role, linkedId };
}

describe("authorized transcript lookup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getStudents).mockResolvedValue([student]);
    vi.mocked(getCourses).mockResolvedValue([course]);
    vi.mocked(getEnrollments).mockResolvedValue([enrollment]);
    vi.mocked(getGradeBooks).mockResolvedValue([gradeBook]);
  });

  it("rejects unauthenticated and cross-student requests before loading records", async () => {
    vi.mocked(getTranscriptRequestUser).mockResolvedValue(null);
    await expect(getAuthorizedTranscript(request(), "student-1")).resolves.toMatchObject({ ok: false, status: 401 });
    expect(getStudents).not.toHaveBeenCalled();

    vi.mocked(getTranscriptRequestUser).mockResolvedValue(user("Student", "student-2"));
    await expect(getAuthorizedTranscript(request(), "student-1")).resolves.toMatchObject({ ok: false, status: 403 });
    expect(getStudents).not.toHaveBeenCalled();
  });

  it("returns a minimized transcript assembled from finalized grade records for an authorized viewer", async () => {
    vi.mocked(getTranscriptRequestUser).mockResolvedValue(user("Student", "student-1"));

    const result = await getAuthorizedTranscript(request(), "student-1");

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    expect(result.transcript.student).toEqual({
      id: "student-1",
      name: "Test Student",
      rollNumber: "ROLL-1",
      department: "Computer Science",
      semester: 4,
    });
    expect(result.transcript.cumulativeGpa).toBe(4);
    expect(result.transcript.student).not.toHaveProperty("email");
    expect(result.transcript.student).not.toHaveProperty("address");
  });

  it("returns not-found for an administrator requesting a missing student", async () => {
    vi.mocked(getTranscriptRequestUser).mockResolvedValue(user("Admin"));
    vi.mocked(getStudents).mockResolvedValue([]);

    await expect(getAuthorizedTranscript(request(), "missing")).resolves.toMatchObject({ ok: false, status: 404 });
  });
});
