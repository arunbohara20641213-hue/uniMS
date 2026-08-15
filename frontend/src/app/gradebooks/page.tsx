"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { GradeBook } from "@/lib/types";

export default function GradeBooksPage() {
  const [gradebooks, setGradebooks] = useState<GradeBook[]>([]);
  useEffect(() => { fetch("/api/gradebooks").then(r => r.json()).then(setGradebooks); }, []);
  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / GradeBooks
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Records</span>
          <h1>GradeBooks</h1>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Enrollment ID</th><th>Components</th><th>Status</th></tr></thead>
          <tbody>
            {gradebooks.map(g => (
              <tr key={g.enrollmentId}>
                <td><Link href={`/gradebooks/${g.enrollmentId}`} className="link">{g.enrollmentId}</Link></td>
                <td>{g.components.length} component{g.components.length !== 1 ? "s" : ""}</td>
                <td>{g.finalized
                  ? <span className="pill">Final: {g.finalGrade?.letterGrade} ({g.finalGrade?.percentage.toFixed(1)}%)</span>
                  : <span className="pill gold">In Progress</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {gradebooks.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No gradebooks yet. Add a grade component from an enrollment to create one.</p>}
      </div>
    </div>
  );
}
