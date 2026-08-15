"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const STATUS_LABELS = ["Present", "Absent", "Late", "Excused"];

export default function AttendanceDetail() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const [data, setData] = useState<any>(null);
  const [date, setDate] = useState("");
  const [status, setStatus] = useState(0);
  const [notes, setNotes] = useState("");
  const [role, setRole] = useState("");

  async function load() {
    const res = await fetch(`/api/attendance/${enrollmentId}`);
    if (res.ok) setData(await res.json());
  }
  useEffect(() => { load(); }, [enrollmentId]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function markAttendance() {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId, date, status, notes }),
    });
    if (res.ok) { setDate(""); setNotes(""); load(); }
    else { const d = await res.json(); alert(d.error); }
  }

  if (!data) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="breadcrumb">
        <Link href="/attendance" className="link">Dashboard / Attendance</Link> / {enrollmentId}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Records</span>
          <h1>Attendance</h1>
        </div>
        <div className="meta">{enrollmentId}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: "Sessions", val: data.total, color: "" },
          { label: "Present", val: data.present, color: "var(--evergreen)" },
          { label: "Absent", val: data.absent, color: "var(--crimson)" },
          { label: "Late", val: data.late, color: "var(--gold)" },
          { label: "Rate", val: `${data.percentage.toFixed(1)}%`, color: data.percentage < 75 ? "var(--crimson)" : "var(--evergreen)" },
        ].map(s => (
          <div key={s.label} className="panel panel-slim" style={{ padding: 20, textAlign: 'center' }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600, color: s.color || 'inherit' }}>{s.val}</div>
            <div className="label" style={{ marginTop: 4, justifyContent: 'center' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {role !== "Student" && (
        <div className="panel panel-slim" style={{ marginBottom: 24 }}>
          <h2>Mark Attendance</h2>
          <div style={{ display: 'flex', gap: 12 }}>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="input" style={{ flex: 1 }} />
            <select value={status} onChange={e => setStatus(Number(e.target.value))} className="input" style={{ width: 120 }}>
              {STATUS_LABELS.map((l, i) => <option key={i} value={i}>{l}</option>)}
            </select>
            <input placeholder="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} className="input" style={{ flex: 1 }} />
            <button onClick={markAttendance} className="btn btn-primary">Mark</button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Date</th><th>Status</th><th>Notes</th></tr></thead>
          <tbody>
            {data.records.map((r: any, i: number) => (
              <tr key={i}>
                <td className="who">{r.date}</td>
                <td>{r.status === 0 ? <span className="pill">Present</span> : r.status === 1 ? <span className="pill warn">Absent</span> : r.status === 2 ? <span className="pill gold">Late</span> : <span className="pill navy">Excused</span>}</td>
                <td className="meta">{r.notes || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.records.length === 0 && <p style={{ padding: 16, opacity: 0.4, fontSize: 13 }}>No records yet.</p>}
      </div>

      <div style={{ marginTop: 24 }}><Link href="/attendance" className="link" style={{ fontSize: 13 }}>← Back to Attendance</Link></div>
    </div>
  );
}
