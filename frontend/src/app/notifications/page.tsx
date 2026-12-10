"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StudentNotification } from "@/lib/types";

interface CurrentUser {
  role: string;
  linkedId: string;
}

interface ErrorResponse {
  error?: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadNotifications() {
      try {
        const [userResponse, notificationResponse] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/notifications"),
        ]);
        const [userData, notificationData] = await Promise.all([
          userResponse.json(),
          notificationResponse.json(),
        ]);
        const user = userData.user as CurrentUser | null;
        if (!user) {
          router.push("/login");
          return;
        }
        if (user.role !== "Student" || !user.linkedId) {
          throw new Error("Notifications are available to linked student accounts.");
        }
        if (!notificationResponse.ok) {
          throw new Error((notificationData as ErrorResponse).error ?? "Unable to load notifications.");
        }
        setNotifications(notificationData as StudentNotification[]);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Unable to load notifications.");
      } finally {
        setLoading(false);
      }
    }
    void loadNotifications();
  }, [router]);

  async function setReadStatus(notification: StudentNotification, read: boolean) {
    setBusyId(notification.notificationId);
    setError("");
    try {
      const response = await fetch(`/api/notifications/${encodeURIComponent(notification.notificationId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read }),
      });
      const data = await response.json() as StudentNotification | ErrorResponse;
      if (!response.ok) throw new Error((data as ErrorResponse).error ?? "Unable to update notification.");
      setNotifications((current) => current.map((item) =>
        item.notificationId === notification.notificationId ? data as StudentNotification : item,
      ));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update notification.");
    } finally {
      setBusyId("");
    }
  }

  const unreadCount = notifications.filter((notification) => !notification.readAt).length;
  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/" className="link">Dashboard</Link> / Notifications</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Updates</span>
          <h1>Notifications</h1>
        </div>
        <span className="pill">{unreadCount} unread</span>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 18 }}>{error}</p>}
      {loading && <p role="status">Loading notifications...</p>}
      {!loading && !error && notifications.length === 0 && (
        <div className="panel panel-slim">You are all caught up. New announcements and reminders will appear here.</div>
      )}
      <div style={{ display: "grid", gap: 12 }}>
        {notifications.map((notification) => (
          <article
            key={notification.notificationId}
            className="panel panel-slim"
            style={{ borderLeft: notification.readAt ? "3px solid var(--line)" : "3px solid var(--evergreen)" }}
          >
            <div className="page-head" style={{ marginBottom: 8 }}>
              <div>
                <span className="eyebrow">{notification.category}{notification.courseCode ? ` · ${notification.courseCode}` : ""}</span>
                <h2>{notification.title}</h2>
              </div>
              <span className="pill">{notification.readAt ? "Read" : "Unread"}</span>
            </div>
            <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{notification.message}</p>
            <div className="page-head" style={{ marginTop: 16, marginBottom: 0 }}>
              <span className="meta">
                {notification.eventDate
                  ? `Event date: ${notification.eventDate} · `
                  : ""}
                Received {new Date(notification.createdAt).toLocaleString()}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busyId === notification.notificationId}
                onClick={() => void setReadStatus(notification, !notification.readAt)}
              >
                {busyId === notification.notificationId
                  ? "Saving..."
                  : notification.readAt ? "Mark unread" : "Mark read"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
