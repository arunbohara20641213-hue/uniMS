"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Attendance } from "@/lib/types";

export default function AttendancePage() {
  const [records, setRecords] = useState<Attendance[]>([]);
  useEffect(() => { fetch("/api/attendance").then(r => r.json()).then(setRecords); }, []);

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Attendance
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Records</span>
          <h1>Attendance Records</h1>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/attendance/scan" className="btn btn-primary">Scan QR</Link>
          <Link href="/attendance/history" className="btn btn-ghost">My QR history</Link>
          <Link href="/attendance/sessions" className="btn btn-ghost">Manage QR sessions</Link>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Enrollment ID</th><th>Sessions</th><th>Present</th><th>Absent</th><th>Late</th><th>Excused</th><th>Rate</th></tr></thead>
          <tbody>
            {records.map(a => {
              const present = a.records.filter(r => r.status === 0).length;
              const absent = a.records.filter(r => r.status === 1).length;
              const late = a.records.filter(r => r.status === 2).length;
              const excused = a.records.filter(r => r.status === 3).length;
              const effective = present + late + excused;
              const pct = a.records.length > 0 ? (effective / a.records.length) * 100 : 0;
              return (
                <tr key={a.enrollmentId}>
                  <td><Link href={`/attendance/${a.enrollmentId}`} className="link">{a.enrollmentId}</Link></td>
                  <td style={{ fontWeight: 500 }}>{a.records.length}</td>
                  <td style={{ color: 'var(--evergreen)', fontWeight: 500 }}>{present}</td>
                  <td style={{ color: 'var(--crimson)', fontWeight: 500 }}>{absent}</td>
                  <td style={{ color: 'var(--gold)', fontWeight: 500 }}>{late}</td>
                  <td>{excused}</td>
                  <td>{pct < 75 ? <span className="pill warn">{pct.toFixed(1)}%</span> : <span className="pill">{pct.toFixed(1)}%</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {records.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No attendance records found.</p>}
      </div>
    </div>
  );
}
