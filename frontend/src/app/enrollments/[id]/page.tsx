"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { EnrollmentStatus } from "@/lib/types";

export default function EnrollmentDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [e, setE] = useState<any>(null);
  const [role, setRole] = useState("");
  useEffect(() => { fetch(`/api/enrollments/${id}`).then(r => r.json()).then(setE); }, [id]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function handleDrop() {
    if (!confirm("Drop this enrollment?")) return;
    const res = await fetch(`/api/enrollments/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/enrollments");
  }

  if (!e) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  const statusPill = e.status === EnrollmentStatus.Active ? "pill" : e.status === EnrollmentStatus.Dropped ? "pill warn" : "pill navy";
  const statusLabel = e.status === EnrollmentStatus.Active ? "Active" : e.status === EnrollmentStatus.Dropped ? "Dropped" : "Completed";

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/enrollments" className="link">Dashboard / Enrollments</Link> / {id}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Registration</span>
          <h1>Enrollment</h1>
        </div>
        <div className="meta">{e.enrollmentId}</div>
      </div>
      <div className="panel panel-slim">
        <div className="detail-grid">
          {[
            { label: "Enrollment ID", val: e.enrollmentId },
            { label: "Student ID", val: <Link href={`/students/${e.studentId}`} className="link">{e.studentId}</Link> },
            { label: "Course Code", val: <Link href={`/courses/${e.courseCode}`} className="link">{e.courseCode}</Link> },
            { label: "Date", val: e.enrollmentDate },
            { label: "Grade", val: e.grade || <span style={{ opacity: 0.3 }}>Not graded</span> },
            { label: "Status", val: <span className={statusPill}>{statusLabel}</span> },
          ].map(f => (
            <div key={f.label} className="field">
              <div className="label">{f.label}</div>
              <div className="value">{f.val}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <Link href="/enrollments" className="btn btn-ghost">← Back</Link>
        {e.status === EnrollmentStatus.Active && role === "Admin" && <button onClick={handleDrop} className="btn btn-danger">Drop Enrollment</button>}
      </div>
    </div>
  );
}
