"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { Student } from "@/lib/types";

export default function StudentDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [student, setStudent] = useState<Student | null>(null);
  const [role, setRole] = useState("");
  useEffect(() => { fetch(`/api/students/${id}`).then(r => r.json()).then(setStudent); }, [id]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function handleDelete() {
    if (!confirm("Delete this student? This will cascade to their enrollments.")) return;
    if ((await fetch(`/api/students/${id}`, { method: "DELETE" })).ok) router.push("/students");
  }

  if (!student) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;

  const fields = [
    { label: "ID", val: student.id },
    { label: "Name", val: student.name },
    { label: "Roll Number", val: student.rollNumber },
    { label: "Department", val: student.department },
    { label: "Semester", val: `Semester ${student.semester}` },
    { label: "CGPA", val: student.cgpa.toFixed(2) },
    { label: "Phone", val: student.phone || "—" },
    { label: "Email", val: student.email || "—" },
    { label: "Address", val: student.address || "—" },
    { label: "Date of Birth", val: student.dateOfBirth || "—" },
  ];

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/students" className="link">Dashboard / Students</Link> / {id}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Affairs</span>
          <h1>{student.name}</h1>
        </div>
        <div className="meta">ID: {student.id}</div>
      </div>

      <div className="panel panel-slim">
        <div className="detail-grid">
          {fields.map(f => (
            <div key={f.label} className="field">
              <div className="label">{f.label}</div>
              <div className="value">{f.val}</div>
            </div>
          ))}
        </div>
        <div style={{ borderTop: '1px dashed var(--line)', marginTop: 20, paddingTop: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>Enrolled Courses</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {student.enrolledCourses.length > 0
              ? student.enrolledCourses.map(c => <Link key={c} href={`/courses/${c}`} className="pill navy">{c}</Link>)
              : <span style={{ fontSize: 13, opacity: 0.4 }}>None</span>}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <Link href="/students" className="btn btn-ghost">← Back</Link>
        {role === "Admin" && <button onClick={handleDelete} className="btn btn-danger">Delete Student</button>}
      </div>
    </div>
  );
}
