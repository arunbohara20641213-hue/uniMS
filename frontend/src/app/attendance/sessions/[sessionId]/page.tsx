"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";

interface SessionDetail {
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

interface CheckinItem {
  checkinId: string;
  enrollmentId: string;
  studentId: string;
  studentName: string;
  checkedInAt: string;
}

interface SessionResponse {
  session: SessionDetail;
  checkins: CheckinItem[];
}

export default function AttendanceSessionDetailPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const [detail, setDetail] = useState<SessionResponse | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch(`/api/attendance/sessions/${sessionId}`);
    const data = await response.json() as SessionResponse & { error?: string };
    if (!response.ok) throw new Error(data.error ?? "Unable to load session report.");
    setDetail(data);
  }

  useEffect(() => {
    load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load session report."));
  }, [sessionId]);

  async function updateSession(action: "close" | "rotate") {
    setBusy(true);
    setError("");
    setQrCode("");
    try {
      const response = await fetch(`/api/attendance/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json() as { qrCode?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to update the session.");
      if (data.qrCode) setQrCode(data.qrCode);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update the session.");
    } finally {
      setBusy(false);
    }
  }

  const active = Boolean(detail && !detail.session.closedAt && !detail.session.expired);
  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/attendance/sessions" className="link">QR sessions</Link> / Report</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Faculty Tools</span>
          <h1>Attendance report</h1>
        </div>
        <Link href="/attendance/sessions" className="btn btn-ghost">All sessions</Link>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 20 }}>{error}</p>}
      {detail && (
        <>
          <section className="panel panel-slim" style={{ marginBottom: 24 }}>
            <h2>{detail.session.courseTitle} <span className="meta">{detail.session.courseCode}</span></h2>
            <div className="grid-4">
              <div><span className="meta">CHECK-INS</span><p style={{ fontSize: 24, marginTop: 6 }}>{detail.session.checkinCount} / {detail.session.expectedStudentCount}</p></div>
              <div><span className="meta">ATTENDANCE</span><p style={{ fontSize: 24, marginTop: 6 }}>{detail.session.attendanceRate.toFixed(1)}%</p></div>
              <div><span className="meta">STARTED</span><p style={{ marginTop: 10 }}>{new Date(detail.session.createdAt).toLocaleString()}</p></div>
              <div><span className="meta">EXPIRES</span><p style={{ marginTop: 10 }}>{new Date(detail.session.expiresAt).toLocaleString()}</p></div>
            </div>
            {active && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="btn btn-primary" disabled={busy} onClick={() => updateSession("rotate")}>Generate a fresh QR code</button>
                <button className="btn btn-danger" disabled={busy} onClick={() => updateSession("close")}>Close session</button>
              </div>
            )}
            {qrCode && <div style={{ marginTop: 16 }}><p style={{ marginBottom: 8 }}>Previous QR token invalidated. Display the new code:</p><img src={qrCode} alt="Rotated QR code for this attendance session" width={240} height={240} /></div>}
          </section>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Student</th><th>Student ID</th><th>Enrollment</th><th>Checked in</th></tr></thead>
              <tbody>
                {detail.checkins.map((checkin) => (
                  <tr key={checkin.checkinId}>
                    <td className="who">{checkin.studentName}</td>
                    <td>{checkin.studentId}</td>
                    <td>{checkin.enrollmentId}</td>
                    <td>{new Date(checkin.checkedInAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {detail.checkins.length === 0 && <p style={{ padding: 24, textAlign: "center", opacity: 0.5 }}>No students have checked in yet.</p>}
          </div>
        </>
      )}
    </div>
  );
}
