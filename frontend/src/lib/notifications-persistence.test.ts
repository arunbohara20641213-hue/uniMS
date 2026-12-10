import { beforeEach, describe, expect, it, vi } from "vitest";
import { getNotifications, saveNotifications } from "./data";
import { publishStudentNotifications } from "./notifications";
import type { StudentNotification } from "./types";

vi.mock("./data", () => ({
  getNotifications: vi.fn(),
  saveNotifications: vi.fn(),
}));

const existing: StudentNotification = {
  notificationId: "existing-1",
  recipientId: "student-1",
  category: "announcement",
  title: "Older notice",
  message: "Earlier message.",
  courseCode: null,
  eventDate: null,
  referenceId: null,
  createdByUserId: "admin-1",
  createdAt: "2026-12-01T00:00:00.000Z",
  readAt: "2026-12-02T00:00:00.000Z",
};

describe("notification persistence", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getNotifications).mockResolvedValue([existing]);
  });

  it("appends new per-student notifications without overwriting history", async () => {
    const created = await publishStudentNotifications(["student-2"], {
      category: "fee",
      title: "Fee due",
      message: "Balance is outstanding.",
      createdByUserId: "admin-1",
    });

    expect(created).toHaveLength(1);
    expect(saveNotifications).toHaveBeenCalledWith([
      existing,
      expect.objectContaining({ recipientId: "student-2", category: "fee", readAt: null }),
    ]);
  });

  it("does not read or write storage when the audience is empty", async () => {
    await expect(publishStudentNotifications([], {
      category: "announcement",
      title: "No recipients",
      message: "No records should be created.",
      createdByUserId: "admin-1",
    })).resolves.toEqual([]);

    expect(getNotifications).not.toHaveBeenCalled();
    expect(saveNotifications).not.toHaveBeenCalled();
  });
});
