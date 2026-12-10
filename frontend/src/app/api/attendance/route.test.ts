import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { getAttendanceRecords, getEnrollments, saveAttendanceRecords } from "@/lib/data";
import { verifyToken } from "@/lib/auth";
import { publishStudentNotifications } from "@/lib/notifications";
import { AttendanceStatus, EnrollmentStatus, type Enrollment } from "@/lib/types";

vi.mock("@/lib/data", () => ({
  getAttendanceRecords: vi.fn(),
  getEnrollments: vi.fn(),
  saveAttendanceRecords: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  verifyToken: vi.fn(),
  requireRole: (user: { role: string } | null, roles: string[]) => user !== null && roles.includes(user.role),
}));

vi.mock("@/lib/notifications", () => ({
  publishStudentNotifications: vi.fn(),
}));

const enrollment: Enrollment = {
  enrollmentId: "enrollment-1",
  studentId: "student-1",
  courseCode: "CS101",
  enrollmentDate: "2026-09-01",
  grade: "",
  status: EnrollmentStatus.Active,
};

function request(status: AttendanceStatus): NextRequest {
  return new NextRequest("http://localhost/api/attendance", {
    method: "POST",
    headers: { Cookie: "session=test", "Content-Type": "application/json" },
    body: JSON.stringify({ enrollmentId: "enrollment-1", date: "2026-12-10", status, notes: "" }),
  });
}

describe("attendance notification integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockResolvedValue({ id: "faculty-1", name: "Faculty", role: "Faculty", exp: 9999999999 });
    vi.mocked(getAttendanceRecords).mockResolvedValue([]);
    vi.mocked(getEnrollments).mockResolvedValue([enrollment]);
  });

  it("notifies only the enrolled student when an absence is recorded", async () => {
    const response = await POST(request(AttendanceStatus.Absent));
    expect(response.status).toBe(201);
    expect(publishStudentNotifications).toHaveBeenCalledWith(["student-1"], expect.objectContaining({
      category: "attendance",
      title: "Absence recorded",
      courseCode: "CS101",
      referenceId: "enrollment-1",
    }));
    expect(saveAttendanceRecords).toHaveBeenCalledWith([
      expect.objectContaining({
        enrollmentId: "enrollment-1",
        records: [expect.objectContaining({ status: AttendanceStatus.Absent })],
      }),
    ]);
  });

  it("does not create an absence notification for present attendance", async () => {
    const response = await POST(request(AttendanceStatus.Present));
    expect(response.status).toBe(201);
    expect(publishStudentNotifications).not.toHaveBeenCalled();
  });
});
