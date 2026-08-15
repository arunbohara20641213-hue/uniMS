"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function GradeBookDetail() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const [data, setData] = useState<any>(null);
  const [compName, setCompName] = useState("");
  const [maxScore, setMaxScore] = useState(100);
  const [weight, setWeight] = useState(0.3);
  const [score, setScore] = useState(0);
  const [role, setRole] = useState("");

  async function load() {
    const res = await fetch(`/api/gradebooks/${enrollmentId}`);
    if (res.ok) setData(await res.json());
  }
  useEffect(() => { load(); }, [enrollmentId]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function addComponent() {
    const res = await fetch(`/api/gradebooks/${enrollmentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "addComponent", component: { name: compName, maxScore, weight, scoreEarned: score, isEntered: true } }),
    });
    if (res.ok) { setCompName(""); setScore(0); load(); }
  }

  async function finalize() {
    const res = await fetch(`/api/gradebooks/${enrollmentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "finalize" }),
    });
    if (res.ok) load(); else { const d = await res.json(); alert(d.error); }
  }

  if (!data) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="breadcrumb">
        <Link href="/gradebooks" className="link">Dashboard / GradeBooks</Link> / {enrollmentId}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Records</span>
          <h1>GradeBook</h1>
        </div>
        <div className="meta">{enrollmentId}</div>
      </div>

      {data.finalized && data.finalGrade ? (
        <div style={{
          background: 'rgba(61,90,68,0.08)', border: '1px solid rgba(61,90,68,0.2)', borderRadius: 3,
          padding: 24, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <div className="label" style={{ color: 'var(--evergreen)', marginBottom: 4 }}>Final Grade</div>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 32, fontWeight: 600, color: 'var(--evergreen)' }}>{data.finalGrade.letterGrade}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--evergreen)' }}>{data.finalGrade.percentage.toFixed(1)}%</div>
            <div style={{ fontSize: 13, color: 'var(--evergreen)', opacity: 0.7 }}>GPA: {data.finalGrade.gpaPoints.toFixed(1)}</div>
          </div>
        </div>
      ) : data.currentPercentage !== null && (
        <div style={{
          background: 'rgba(27,42,74,0.06)', border: '1px solid rgba(27,42,74,0.15)', borderRadius: 3,
          padding: 16, marginBottom: 24
        }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--navy)' }}>Current Grade: {data.currentPercentage.toFixed(1)}%</span>
        </div>
      )}

      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table className="data-table">
          <thead><tr><th>Component</th><th>Max</th><th>Weight</th><th>Score</th><th>Status</th></tr></thead>
          <tbody>
            {data.components.map((c: any, i: number) => (
              <tr key={i}>
                <td className="who">{c.name}</td>
                <td>{c.maxScore}</td>
                <td>{(c.weight * 100).toFixed(0)}%</td>
                <td style={{ fontWeight: 500 }}>{c.isEntered ? c.scoreEarned : "—"}</td>
                <td>{c.isEntered ? <span className="pill">Entered</span> : <span className="pill gold">Pending</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.components.length === 0 && <p style={{ padding: 16, opacity: 0.4, fontSize: 13 }}>No components yet.</p>}
      </div>

      {!data.finalized && (
        <>
          {role !== "Student" && (
            <div className="panel panel-slim" style={{ marginBottom: 24 }}>
              <h2>Add Component</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
                <input placeholder="Name" value={compName} onChange={e => setCompName(e.target.value)} className="input" />
                <input type="number" placeholder="Max" value={maxScore} onChange={e => setMaxScore(Number(e.target.value))} className="input" />
                <input type="number" step="0.05" placeholder="Weight (0-1)" value={weight} onChange={e => setWeight(Number(e.target.value))} className="input" />
                <input type="number" placeholder="Score" value={score} onChange={e => setScore(Number(e.target.value))} className="input" />
              </div>
              <button onClick={addComponent} className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Add Component</button>
            </div>
          )}
          {data.components.length > 0 && data.currentPercentage !== null && role !== "Student" && (
            <button onClick={finalize} className="btn btn-success">Finalize Grade</button>
          )}
        </>
      )}

      <div style={{ marginTop: 24 }}><Link href="/gradebooks" className="link" style={{ fontSize: 13 }}>← Back to GradeBooks</Link></div>
    </div>
  );
}
