"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Course } from "@/lib/types";

interface SessionItem {
  sessionId: string;
  courseCode: string;
  courseTitle: string;
  createdAt: string;
  expiresAt: string;
  closedAt: string | null;
  expectedStudentCount: number;
  checkinCount: number;
  attendanceRate: number;
  expired: boolean;
}

interface CreatedSession {
  session: SessionItem;
  courseTitle: string;
  qrCode: string;
}

interface CurrentUser {
  role: string;
  linkedId?: string;
}

export default function AttendanceSessionsPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [courseCode, setCourseCode] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [created, setCreated] = useState<CreatedSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const [userResponse, coursesResponse, sessionsResponse] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/courses"),
      fetch("/api/attendance/sessions"),
    ]);
    const userData = await userResponse.json();
    const courseData = await coursesResponse.json();
    const sessionData = await sessionsResponse.json();
    if (!userData.user) {
      router.push("/login");
      return;
    }
    setUser(userData.user);
    if (coursesResponse.ok) setCourses(courseData as Course[]);
    if (!sessionsResponse.ok) throw new Error(sessionData.error ?? "Unable to load attendance sessions.");
    setSessions(sessionData as SessionItem[]);
  }

  useEffect(() => {
    load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load attendance sessions."));
  }, [router]);

  const manageableCourses = useMemo(() => courses.filter((course) =>
    user?.role === "Admin" || (user?.role === "Faculty" && course.instructorId === user.linkedId),
  ), [courses, user]);

  async function createSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/attendance/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseCode, durationMinutes }),
      });
      const data = await response.json() as CreatedSession & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to create the attendance session.");
      setCreated(data);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create the attendance session.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/attendance" className="link">Attendance</Link> / Manage QR sessions</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Faculty Tools</span>
          <h1>QR attendance sessions</h1>
        </div>
        <Link href="/attendance/scan" className="btn btn-ghost">Student scan</Link>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 20 }}>{error}</p>}
      <div className="detail-grid" style={{ marginBottom: 28 }}>
        <section className="panel panel-slim">
          <h2>Create a session</h2>
          <form onSubmit={createSession}>
            <label htmlFor="attendance-course">Course</label>
            <select id="attendance-course" className="input" value={courseCode} onChange={(event) => setCourseCode(event.target.value)} required>
              <option value="">Select a course</option>
              {manageableCourses.map((course) => <option key={course.courseCode} value={course.courseCode}>{course.courseCode} — {course.title}</option>)}
            </select>
            <label htmlFor="attendance-duration" style={{ marginTop: 14 }}>QR validity (minutes)</label>
            <input
              id="attendance-duration"
              className="input"
              type="number"
              min={1}
              max={30}
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(Number(event.target.value))}
              required
            />
            <button className="btn btn-primary" disabled={busy || manageableCourses.length === 0} style={{ marginTop: 14 }}>
              {busy ? "Creating..." : "Create QR session"}
            </button>
          </form>
          {manageableCourses.length === 0 && <p style={{ marginTop: 12, opacity: 0.6 }}>No courses are assigned to your account.</p>}
        </section>
        {created && (
          <section className="panel panel-slim">
            <h2>Show this QR code to students</h2>
            <p style={{ marginBottom: 12 }}>{created.courseTitle} — expires {new Date(created.session.expiresAt).toLocaleTimeString()}</p>
            <img src={created.qrCode} alt="Unique QR code for this attendance session" width={240} height={240} />
            <p style={{ marginTop: 12 }}>
              <Link className="link" href={`/attendance/sessions/${created.session.sessionId}`}>Open attendance report</Link>
            </p>
            <p style={{ fontSize: 12, opacity: 0.6, marginTop: 8 }}>Keep the code visible only during this session. It expires automatically.</p>
          </section>
        )}
      </div>
      <h2 style={{ fontFamily: "Fraunces, serif", fontSize: 20, marginBottom: 14 }}>Session history</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Course</th><th>Created</th><th>Expires</th><th>Check-ins</th><th>Attendance rate</th><th>Status</th></tr></thead>
          <tbody>
            {sessions.map((session) => {
              const closed = Boolean(session.closedAt);
              const active = !closed && !session.expired;
              return (
                <tr key={session.sessionId}>
                  <td><Link className="link" href={`/attendance/sessions/${session.sessionId}`}>{session.courseCode} — {session.courseTitle}</Link></td>
                  <td>{new Date(session.createdAt).toLocaleString()}</td>
                  <td>{new Date(session.expiresAt).toLocaleTimeString()}</td>
                  <td>{session.checkinCount} / {session.expectedStudentCount}</td>
                  <td>{session.attendanceRate.toFixed(1)}%</td>
                  <td><span className={`pill${active ? " good" : " warn"}`}>{active ? "active" : closed ? "closed" : "expired"}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sessions.length === 0 && <p style={{ padding: 24, textAlign: "center", opacity: 0.5 }}>No QR sessions have been created.</p>}
      </div>
    </div>
  );
}
