import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PUT } from "./route";
import { getAttendanceRecords, getEnrollments, saveAttendanceRecords } from "@/lib/data";
import { verifyToken } from "@/lib/auth";
import { publishStudentNotifications } from "@/lib/notifications";
import { AttendanceStatus, EnrollmentStatus, type Attendance, type Enrollment } from "@/lib/types";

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

const attendance: Attendance = {
  enrollmentId: "enrollment-1",
  records: [{ date: "2026-12-10", status: AttendanceStatus.Present, notes: "" }],
};

const enrollment: Enrollment = {
  enrollmentId: "enrollment-1",
  studentId: "student-1",
  courseCode: "CS101",
  enrollmentDate: "2026-09-01",
  grade: "",
  status: EnrollmentStatus.Active,
};

function request(): NextRequest {
  return new NextRequest("http://localhost/api/attendance/enrollment-1", {
    method: "PUT",
    headers: { Cookie: "session=test", "Content-Type": "application/json" },
    body: JSON.stringify({ action: "updateStatus", date: "2026-12-10", status: AttendanceStatus.Absent }),
  });
}

describe("attendance status notification integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockResolvedValue({ id: "faculty-1", name: "Faculty", role: "Faculty", exp: 9999999999 });
    vi.mocked(getAttendanceRecords).mockResolvedValue([attendance]);
    vi.mocked(getEnrollments).mockResolvedValue([enrollment]);
  });

  it("sends an absence alert only on a transition to absent", async () => {
    const context = { params: Promise.resolve({ enrollmentId: "enrollment-1" }) };
    expect((await PUT(request(), context)).status).toBe(200);
    expect(publishStudentNotifications).toHaveBeenCalledTimes(1);
    expect(publishStudentNotifications).toHaveBeenCalledWith(["student-1"], expect.objectContaining({
      category: "attendance",
      referenceId: "enrollment-1",
    }));

    expect((await PUT(request(), context)).status).toBe(200);
    expect(publishStudentNotifications).toHaveBeenCalledTimes(1);
    expect(saveAttendanceRecords).toHaveBeenCalledTimes(2);
  });
});
