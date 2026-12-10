import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { getFees, saveFees } from "@/lib/data";
import { verifyToken } from "@/lib/auth";
import { publishStudentNotifications } from "@/lib/notifications";

vi.mock("@/lib/data", () => ({
  getFees: vi.fn(),
  saveFees: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  verifyToken: vi.fn(),
  requireRole: (user: { role: string } | null, roles: string[]) => user !== null && roles.includes(user.role),
}));

vi.mock("@/lib/notifications", () => ({
  isValidNotificationDate: (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  },
  publishStudentNotifications: vi.fn(),
}));

function request(dueDate?: string): NextRequest {
  return new NextRequest("http://localhost/api/fees", {
    method: "POST",
    headers: { Cookie: "session=test", "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: "student-1",
      type: "Tuition",
      amount: 125,
      ...(dueDate ? { dueDate } : {}),
    }),
  });
}

describe("fee reminder integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockResolvedValue({ id: "admin-1", name: "Admin", role: "Admin", exp: 9999999999 });
    vi.mocked(getFees).mockResolvedValue([]);
  });

  it("notifies the billed student when an unpaid invoice has a due date", async () => {
    const response = await POST(request("2027-01-15"));
    expect(response.status).toBe(201);
    expect(publishStudentNotifications).toHaveBeenCalledWith(["student-1"], expect.objectContaining({
      category: "fee",
      title: "Fee due reminder",
      eventDate: "2027-01-15",
      referenceId: "student-1",
    }));
    expect(saveFees).toHaveBeenCalled();
  });

  it("does not create a fee reminder without a due date", async () => {
    const response = await POST(request());
    expect(response.status).toBe(201);
    expect(publishStudentNotifications).not.toHaveBeenCalled();
  });
});
