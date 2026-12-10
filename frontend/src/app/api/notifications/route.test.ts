import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { PATCH } from "./[notificationId]/route";
import {
  getCourses,
  getEnrollments,
  getFaculty,
  getStudents,
  getNotifications,
  saveNotifications,
} from "@/lib/data";
import { getNotificationRequestUser, type NotificationRequestUser } from "@/lib/notification-request-user";
import { publishStudentNotifications } from "@/lib/notifications";
import { EnrollmentStatus, type Course, type Enrollment, type Faculty, type Student, type StudentNotification } from "@/lib/types";

vi.mock("@/lib/data", () => ({
  getCourses: vi.fn(),
  getEnrollments: vi.fn(),
  getFaculty: vi.fn(),
  getStudents: vi.fn(),
  getNotifications: vi.fn(),
  saveNotifications: vi.fn(),
}));

vi.mock("@/lib/notification-request-user", () => ({
  getNotificationRequestUser: vi.fn(),
  isNotificationRecipient: (user: NotificationRequestUser | null, recipientId: string) =>
    user?.role === "Student" && user.linkedId === recipientId,
}));

vi.mock("@/lib/notifications", () => ({
  isValidNotificationDate: (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  },
  publishStudentNotifications: vi.fn(),
}));

const course: Course = {
  courseCode: "CS101",
  title: "Foundations",
  credits: 3,
  department: "Computer Science",
  instructorId: "faculty-1",
  maxCapacity: 30,
  enrolledStudents: ["student-1"],
};

const faculty: Faculty = {
  id: "faculty-1",
  name: "Test Faculty",
  phone: "",
  email: "faculty@example.test",
  address: "",
  dateOfBirth: "",
  employeeId: "EMP-1",
  department: "Computer Science",
  designation: "Lecturer",
  salary: 0,
  coursesTaught: ["CS101"],
};

const students: Student[] = [
  { id: "student-1", name: "Student One", phone: "", email: "", address: "", dateOfBirth: "", rollNumber: "R1", department: "CS", semester: 1, cgpa: 0, enrolledCourses: [] },
  { id: "student-2", name: "Student Two", phone: "", email: "", address: "", dateOfBirth: "", rollNumber: "R2", department: "CS", semester: 1, cgpa: 0, enrolledCourses: [] },
];

const enrollments: Enrollment[] = [
  { enrollmentId: "enrollment-1", studentId: "student-1", courseCode: "CS101", enrollmentDate: "2026-09-01", grade: "", status: EnrollmentStatus.Active },
  { enrollmentId: "enrollment-2", studentId: "student-2", courseCode: "CS101", enrollmentDate: "2026-09-01", grade: "", status: EnrollmentStatus.Dropped },
];

const notifications: StudentNotification[] = [
  {
    notificationId: "notification-1",
    recipientId: "student-1",
    category: "announcement",
    title: "Welcome",
    message: "Welcome to the term.",
    courseCode: null,
    eventDate: null,
    referenceId: null,
    createdByUserId: "admin-1",
    createdAt: "2026-12-01T10:00:00.000Z",
    readAt: null,
  },
  {
    ...{
      notificationId: "notification-2",
      recipientId: "student-2",
      category: "fee" as const,
      title: "Fee reminder",
      message: "Balance due.",
      courseCode: null,
      eventDate: "2026-12-15",
      referenceId: "student-2",
      createdByUserId: "admin-1",
      createdAt: "2026-12-02T10:00:00.000Z",
      readAt: null,
    },
  },
];

function request(path: string, method: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

function user(role: NotificationRequestUser["role"], linkedId = ""): NotificationRequestUser {
  return { id: `${role.toLowerCase()}-1`, name: "Test User", role, linkedId };
}

describe("notification endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getNotificationRequestUser).mockResolvedValue(null);
    vi.mocked(getCourses).mockResolvedValue([course]);
    vi.mocked(getEnrollments).mockResolvedValue(enrollments);
    vi.mocked(getFaculty).mockResolvedValue([faculty]);
    vi.mocked(getStudents).mockResolvedValue(students);
    vi.mocked(getNotifications).mockResolvedValue(notifications);
    vi.mocked(publishStudentNotifications).mockResolvedValue([]);
  });

  it("returns only the authenticated student's history", async () => {
    vi.mocked(getNotificationRequestUser).mockResolvedValue(user("Student", "student-1"));

    const response = await GET(request("/api/notifications", "GET"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([notifications[0]]);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("sends admin announcements to all students and faculty reminders only to active course enrollments", async () => {
    vi.mocked(getNotificationRequestUser).mockResolvedValue(user("Admin"));
    vi.mocked(publishStudentNotifications).mockResolvedValue([notifications[0]!]);
    const adminResponse = await POST(request("/api/notifications", "POST", {
      category: "announcement",
      title: "Term notice",
      message: "Classes begin Monday.",
    }));
    expect(adminResponse.status).toBe(201);
    expect(publishStudentNotifications).toHaveBeenLastCalledWith(["student-1", "student-2"], expect.objectContaining({
      category: "announcement",
      createdByUserId: "admin-1",
    }));

    vi.mocked(getNotificationRequestUser).mockResolvedValue(user("Faculty", "faculty-1"));
    const facultyResponse = await POST(request("/api/notifications", "POST", {
      category: "exam",
      title: "Exam reminder",
      message: "Exam in the main hall.",
      courseCode: "CS101",
      eventDate: "2099-01-15",
    }));
    expect(facultyResponse.status).toBe(201);
    expect(publishStudentNotifications).toHaveBeenLastCalledWith(["student-1"], expect.objectContaining({
      category: "exam",
      courseCode: "CS101",
      eventDate: "2099-01-15",
    }));
  });

  it("rejects unauthorized and invalid exam announcements", async () => {
    const body = {
      category: "exam",
      title: "Reminder",
      message: "Exam coming soon.",
      courseCode: "CS101",
      eventDate: "2099-02-29",
    };
    expect((await POST(request("/api/notifications", "POST", body))).status).toBe(401);

    vi.mocked(getNotificationRequestUser).mockResolvedValue(user("Student", "student-1"));
    expect((await POST(request("/api/notifications", "POST", body))).status).toBe(403);

    vi.mocked(getNotificationRequestUser).mockResolvedValue(user("Admin"));
    expect((await POST(request("/api/notifications", "POST", body))).status).toBe(400);
    expect(publishStudentNotifications).not.toHaveBeenCalled();
  });

  it("allows students to update only their own read status", async () => {
    vi.mocked(getNotificationRequestUser).mockResolvedValue(user("Student", "student-1"));
    const response = await PATCH(
      request("/api/notifications/notification-1", "PATCH", { read: true }),
      { params: Promise.resolve({ notificationId: "notification-1" }) },
    );
    expect(response.status).toBe(200);
    const updated = await response.json() as StudentNotification;
    expect(updated.readAt).toEqual(expect.any(String));
    expect(saveNotifications).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ notificationId: "notification-1", readAt: updated.readAt }),
    ]));

    const foreign = await PATCH(
      request("/api/notifications/notification-2", "PATCH", { read: true }),
      { params: Promise.resolve({ notificationId: "notification-2" }) },
    );
    expect(foreign.status).toBe(404);
    expect(saveNotifications).toHaveBeenCalledTimes(1);
  });
});
