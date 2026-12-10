import { describe, expect, it } from "vitest";
import { buildStudentNotifications, isValidNotificationDate } from "./notifications";

describe("student notification creation", () => {
  it("creates distinct unread records for unique recipients", () => {
    const notifications = buildStudentNotifications(
      ["student-1", "student-1", "student-2"],
      {
        category: "exam",
        title: "Exam reminder",
        message: "Exam is approaching.",
        createdByUserId: "faculty-1",
        courseCode: "CS101",
        eventDate: "2027-01-15",
      },
      "2026-12-10T00:00:00.000Z",
    );

    expect(notifications).toHaveLength(2);
    expect(notifications.map((notification) => notification.recipientId)).toEqual(["student-1", "student-2"]);
    expect(notifications[0]).toMatchObject({
      category: "exam",
      title: "Exam reminder",
      courseCode: "CS101",
      eventDate: "2027-01-15",
      createdByUserId: "faculty-1",
      createdAt: "2026-12-10T00:00:00.000Z",
      readAt: null,
    });
    expect(notifications[0]?.notificationId).not.toBe(notifications[1]?.notificationId);
  });

  it("validates real calendar dates", () => {
    expect(isValidNotificationDate("2028-02-29")).toBe(true);
    expect(isValidNotificationDate("2027-02-29")).toBe(false);
    expect(isValidNotificationDate("15-01-2027")).toBe(false);
  });
});
