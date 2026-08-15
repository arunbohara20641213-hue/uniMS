"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { Course } from "@/lib/types";

export default function CourseDetail() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [c, setC] = useState<Course | null>(null);
  const [role, setRole] = useState("");
  useEffect(() => { fetch(`/api/courses/${code}`).then(r => r.json()).then(setC); }, [code]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function handleDelete() {
    if (!confirm("Delete this course? This will cascade to enrollments.")) return;
    if ((await fetch(`/api/courses/${code}`, { method: "DELETE" })).ok) router.push("/courses");
  }

  if (!c) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  const pct = Math.round((c.enrolledStudents.length / c.maxCapacity) * 100);
  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/courses" className="link">Dashboard / Courses</Link> / {code}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Catalog</span>
          <h1>{c.title}</h1>
        </div>
        <div className="meta">{c.courseCode}</div>
      </div>
      <div className="panel panel-slim">
        <div className="detail-grid">
          {[
            { label: "Code", val: c.courseCode }, { label: "Title", val: c.title },
            { label: "Credits", val: c.credits }, { label: "Department", val: c.department },
            { label: "Instructor", val: c.instructorId || "Not assigned" },
          ].map(f => (
            <div key={f.label} className="field">
              <div className="label">{f.label}</div>
              <div className="value">{f.val}</div>
            </div>
          ))}
          <div className="field">
            <div className="label">Capacity</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--line)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 3,
                  background: pct >= 90 ? 'var(--crimson)' : pct >= 75 ? 'var(--gold)' : 'var(--evergreen)',
                  width: `${pct}%`
                }} />
              </div>
              <span style={{ fontWeight: 500, fontSize: 13 }}>{c.enrolledStudents.length}/{c.maxCapacity}</span>
            </div>
          </div>
        </div>
        <div style={{ borderTop: '1px dashed var(--line)', marginTop: 20, paddingTop: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>Enrolled Students</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {c.enrolledStudents.length > 0
              ? c.enrolledStudents.map(s => <Link key={s} href={`/students/${s}`} className="pill navy">{s}</Link>)
              : <span style={{ fontSize: 13, opacity: 0.4 }}>No students enrolled</span>}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <Link href="/courses" className="btn btn-ghost">← Back</Link>
        {role === "Admin" && <button onClick={handleDelete} className="btn btn-danger">Delete Course</button>}
      </div>
    </div>
  );
}
