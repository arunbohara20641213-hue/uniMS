import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getUsers } from "./data";
import { verifyToken } from "./auth";
import { getRequestUser } from "./request-user";
import type { User } from "./types";

vi.mock("./data", () => ({ getUsers: vi.fn() }));
vi.mock("./auth", () => ({ verifyToken: vi.fn() }));

describe("request user resolution", () => {
  const account: User = {
    id: "student-account",
    name: "Synthetic Student",
    email: "student@example.test",
    role: "Student",
    passwordHash: "test-hash",
    linkedId: "student-123",
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("uses the current stored account role and linked student ID", async () => {
    vi.mocked(verifyToken).mockResolvedValue({
      id: account.id,
      name: account.name,
      role: "Admin",
      exp: Math.floor(Date.now() / 1000) + 60,
    });
    vi.mocked(getUsers).mockResolvedValue([account]);

    const request = new NextRequest("http://localhost/api/attendance/checkin", {
      headers: { Cookie: "session=signed-session" },
    });
    await expect(getRequestUser(request)).resolves.toEqual({
      id: "student-account",
      name: "Synthetic Student",
      role: "Student",
      linkedId: "student-123",
    });
  });

  it("rejects requests without a session cookie or a matching stored user", async () => {
    const noCookie = new NextRequest("http://localhost/api/attendance/checkin");
    await expect(getRequestUser(noCookie)).resolves.toBeNull();
    expect(verifyToken).not.toHaveBeenCalled();

    vi.mocked(verifyToken).mockResolvedValue({
      id: "deleted-user",
      name: "Deleted",
      role: "Student",
      exp: Math.floor(Date.now() / 1000) + 60,
    });
    vi.mocked(getUsers).mockResolvedValue([account]);
    const withCookie = new NextRequest("http://localhost/api/attendance/checkin", {
      headers: { Cookie: "session=signed-session" },
    });
    await expect(getRequestUser(withCookie)).resolves.toBeNull();
  });
});
