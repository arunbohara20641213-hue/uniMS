import { randomUUID } from "node:crypto";
import { getNotifications, saveNotifications } from "./data";
import type { NotificationCategory, StudentNotification } from "./types";

export interface NotificationDraft {
  category: NotificationCategory;
  title: string;
  message: string;
  createdByUserId: string;
  courseCode?: string;
  eventDate?: string;
  referenceId?: string;
}

export function isValidNotificationDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function buildStudentNotifications(
  recipientIds: string[],
  draft: NotificationDraft,
  createdAt = new Date().toISOString(),
): StudentNotification[] {
  return [...new Set(recipientIds)].map((recipientId) => ({
    notificationId: randomUUID(),
    recipientId,
    category: draft.category,
    title: draft.title,
    message: draft.message,
    courseCode: draft.courseCode ?? null,
    eventDate: draft.eventDate ?? null,
    referenceId: draft.referenceId ?? null,
    createdByUserId: draft.createdByUserId,
    createdAt,
    readAt: null,
  }));
}

export async function publishStudentNotifications(
  recipientIds: string[],
  draft: NotificationDraft,
): Promise<StudentNotification[]> {
  const notifications = buildStudentNotifications(recipientIds, draft);
  if (notifications.length === 0) return [];
  const existing = await getNotifications();
  await saveNotifications([...existing, ...notifications]);
  return notifications;
}
