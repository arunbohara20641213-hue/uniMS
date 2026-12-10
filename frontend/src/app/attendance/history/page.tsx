"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface AttendanceHistoryItem {
  sessionId: string;
  courseCode: string;
  courseTitle: string;
  createdAt: string;
  checkedInAt: string | null;
  status: "present" | "absent" | "pending";
}

interface HistoryResponse {
  sessions: AttendanceHistoryItem[];
  summary: { totalSessions: number; attended: number; missed: number; percentage: number };
}

export default function AttendanceHistoryPage() {
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/attendance/history")
      .then(async (response) => {
        const data = await response.json() as HistoryResponse & { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Unable to load attendance history.");
        setHistory(data);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load attendance history."));
  }, []);

  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/attendance" className="link">Attendance</Link> / My history</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Records</span>
          <h1>My QR attendance</h1>
        </div>
        <Link href="/attendance/scan" className="btn btn-primary">Scan a session</Link>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 20 }}>{error}</p>}
      {history && (
        <>
          <div className="grid-4">
            <div className="stat navy"><span className="code">CONCLUDED</span><span className="num">{history.summary.totalSessions}</span><span className="label">Attendance sessions</span></div>
            <div className="stat good"><span className="code">PRESENT</span><span className="num">{history.summary.attended}</span><span className="label">Attended</span></div>
            <div className="stat alert"><span className="code">ABSENT</span><span className="num">{history.summary.missed}</span><span className="label">Missed</span></div>
            <div className="stat gold"><span className="code">RATE</span><span className="num">{history.summary.percentage.toFixed(1)}%</span><span className="label">Attendance rate</span></div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Course</th><th>Session date</th><th>Check-in time</th><th>Status</th></tr></thead>
              <tbody>
                {history.sessions.map((session) => (
                  <tr key={session.sessionId}>
                    <td><span className="who">{session.courseTitle}</span><br /><span className="meta">{session.courseCode}</span></td>
                    <td>{new Date(session.createdAt).toLocaleString()}</td>
                    <td>{session.checkedInAt ? new Date(session.checkedInAt).toLocaleTimeString() : "—"}</td>
                    <td>
                      <span className={`pill${session.status === "absent" ? " warn" : session.status === "pending" ? " gold" : ""}`}>
                        {session.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.sessions.length === 0 && <p style={{ padding: 24, textAlign: "center", opacity: 0.5 }}>No QR attendance sessions found.</p>}
          </div>
        </>
      )}
    </div>
  );
}
