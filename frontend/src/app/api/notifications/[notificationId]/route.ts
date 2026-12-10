import { NextRequest, NextResponse } from "next/server";
import { getNotifications, saveNotifications } from "@/lib/data";
import { getNotificationRequestUser, isNotificationRecipient } from "@/lib/notification-request-user";

type RouteContext = { params: Promise<{ notificationId: string }> };

async function readBody(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? body as Record<string, unknown>
      : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const user = await getNotificationRequestUser(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "Student" || !user.linkedId) {
    return NextResponse.json({ error: "Only linked students can update notification status." }, { status: 403 });
  }

  const body = await readBody(req);
  if (!body || typeof body.read !== "boolean") {
    return NextResponse.json({ error: "Provide a boolean read status." }, { status: 400 });
  }

  const { notificationId } = await params;
  const notifications = await getNotifications();
  const notification = notifications.find((item) =>
    item.notificationId === notificationId
    && isNotificationRecipient(user, item.recipientId),
  );
  if (!notification) return NextResponse.json({ error: "Notification not found." }, { status: 404 });

  notification.readAt = body.read ? new Date().toISOString() : null;
  await saveNotifications(notifications);
  return NextResponse.json(notification);
}
