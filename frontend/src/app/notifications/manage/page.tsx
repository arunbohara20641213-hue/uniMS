"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Course } from "@/lib/types";

interface CurrentUser {
  id: string;
  role: string;
  linkedId: string;
}

interface ErrorResponse {
  error?: string;
}

export default function NotificationManagementPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [category, setCategory] = useState<"announcement" | "exam">("announcement");
  const [courseCode, setCourseCode] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function initialize() {
      try {
        const userResponse = await fetch("/api/auth/me");
        const userData = await userResponse.json();
        if (!userData.user) {
          router.push("/login");
          return;
        }
        const currentUser = userData.user as CurrentUser;
        if (currentUser.role !== "Admin" && currentUser.role !== "Faculty") {
          setError("Only administrators and faculty can send announcements.");
          return;
        }
        if (currentUser.role === "Faculty" && !currentUser.linkedId) {
          setError("Your faculty account is not linked to a faculty record.");
          return;
        }
        setUser(currentUser);

        const coursesResponse = await fetch("/api/courses");
        if (!coursesResponse.ok) throw new Error("Unable to load courses.");
        const allCourses = await coursesResponse.json() as Course[];
        if (currentUser.role === "Faculty") {
          const assignedCourses = allCourses.filter((course) =>
            course.instructorId === currentUser.linkedId,
          );
          setCourses(assignedCourses);
          setCourseCode(assignedCourses[0]?.courseCode ?? "");
        } else {
          setCourses(allCourses);
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Unable to prepare announcement.");
      }
    }
    void initialize();
  }, [router]);

  async function sendAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title,
          message,
          courseCode,
          ...(category === "exam" ? { eventDate } : {}),
        }),
      });
      const data = await response.json() as { sent?: number } & ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to send announcement.");
      setNotice(`Notification sent to ${data.sent ?? 0} student(s).`);
      setTitle("");
      setMessage("");
      setEventDate("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to send announcement.");
    } finally {
      setBusy(false);
    }
  }

  const facultyNeedsCourse = user?.role === "Faculty";
  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/" className="link">Dashboard</Link> / Announcements</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Updates</span>
          <h1>Announcements & reminders</h1>
        </div>
        <Link href="/notifications" className="btn btn-ghost">Student center</Link>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 16 }}>{error}</p>}
      {notice && <p role="status" style={{ color: "var(--evergreen)", marginBottom: 16 }}>{notice}</p>}

      {(user?.role === "Admin" || user?.role === "Faculty") && (
        <section className="panel panel-slim" style={{ maxWidth: 820 }}>
          <h2>Send a student update</h2>
          <p style={{ margin: "8px 0 18px", opacity: 0.7 }}>
            Students are resolved from university records. Recipients cannot be supplied by the browser.
          </p>
          <form onSubmit={sendAnnouncement}>
            <div className="detail-grid">
              <div>
                <label htmlFor="notification-category">Type</label>
                <select
                  id="notification-category"
                  className="input"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as "announcement" | "exam")}
                >
                  <option value="announcement">Announcement</option>
                  <option value="exam">Exam reminder</option>
                </select>
              </div>
              <div>
                <label htmlFor="notification-course">Audience</label>
                <select
                  id="notification-course"
                  className="input"
                  value={courseCode}
                  required={facultyNeedsCourse}
                  onChange={(event) => setCourseCode(event.target.value)}
                >
                  {user.role === "Admin" && <option value="">All students</option>}
                  {courses.map((course) => (
                    <option key={course.courseCode} value={course.courseCode}>{course.courseCode} — {course.title}</option>
                  ))}
                </select>
              </div>
              {category === "exam" && (
                <div>
                  <label htmlFor="notification-event-date">Exam date</label>
                  <input
                    id="notification-event-date"
                    className="input"
                    type="date"
                    value={eventDate}
                    onChange={(event) => setEventDate(event.target.value)}
                    required
                  />
                </div>
              )}
            </div>
            <label htmlFor="notification-title" style={{ marginTop: 16 }}>Title</label>
            <input
              id="notification-title"
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              required
            />
            <label htmlFor="notification-message" style={{ marginTop: 12 }}>Message</label>
            <textarea
              id="notification-message"
              className="input"
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={2000}
              required
            />
            <button
              className="btn btn-primary"
              style={{ marginTop: 16 }}
              disabled={busy || (facultyNeedsCourse && !courseCode)}
            >
              {busy ? "Sending..." : "Send notification"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
