import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { PUT } from "./[code]/route";
import { getCourses, saveCourses } from "@/lib/data";
import { verifyToken } from "@/lib/auth";
import type { Course } from "@/lib/types";

vi.mock("@/lib/data", () => ({
  getCourses: vi.fn(),
  saveCourses: vi.fn(),
  getDepartments: vi.fn(),
  saveDepartments: vi.fn(),
  getEnrollments: vi.fn(),
  saveEnrollments: vi.fn(),
  getStudents: vi.fn(),
  saveStudents: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  verifyToken: vi.fn(),
  requireRole: (user: { role: string } | null, roles: string[]) => user !== null && roles.includes(user.role),
}));

const intro: Course = {
  courseCode: "CS101",
  title: "Introduction",
  credits: 3,
  department: "CS",
  instructorId: "",
  maxCapacity: 30,
  enrolledStudents: [],
};

const intermediate: Course = {
  courseCode: "CS201",
  title: "Intermediate",
  credits: 3,
  department: "CS",
  instructorId: "",
  maxCapacity: 30,
  enrolledStudents: [],
  prerequisites: ["CS101"],
};

function request(path: string, method: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: { Cookie: "session=test", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("course prerequisite management API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockResolvedValue({ id: "admin-1", name: "Admin", role: "Admin", exp: 9999999999 });
    vi.mocked(getCourses).mockResolvedValue([{ ...intro }, { ...intermediate, prerequisites: ["CS101"] }]);
  });

  it("creates a course with multiple prerequisites and an any rule", async () => {
    const response = await POST(request("/api/courses", "POST", {
      courseCode: "CS301",
      title: "Advanced",
      credits: 4,
      department: "CS",
      maxCapacity: 25,
      prerequisites: ["CS101", "CS201"],
      prerequisiteRule: "any",
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      courseCode: "CS301",
      prerequisites: ["CS101", "CS201"],
      prerequisiteRule: "any",
    });
    expect(saveCourses).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ courseCode: "CS301", prerequisiteRule: "any" }),
    ]));
  });

  it("rejects updates that create a prerequisite cycle", async () => {
    const response = await PUT(
      request("/api/courses/CS101", "PUT", { prerequisites: ["CS201"], prerequisiteRule: "all" }),
      { params: Promise.resolve({ code: "CS101" }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      errors: expect.arrayContaining(["Prerequisite relationships cannot contain a cycle."]),
    });
    expect(saveCourses).not.toHaveBeenCalled();
  });

  it("rejects unauthorized course configuration", async () => {
    vi.mocked(verifyToken).mockResolvedValue(null);
    const response = await POST(request("/api/courses", "POST", {
      courseCode: "CS301",
      title: "Advanced",
      credits: 4,
      department: "CS",
      maxCapacity: 25,
      prerequisites: ["CS101"],
    }));

    expect(response.status).toBe(403);
    expect(saveCourses).not.toHaveBeenCalled();
  });
});
