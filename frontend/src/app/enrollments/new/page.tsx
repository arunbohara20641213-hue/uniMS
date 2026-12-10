"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface EnrollmentError {
  error?: string;
  missingPrerequisites?: string[];
  prerequisiteRule?: "all" | "any";
}

export default function NewEnrollment() {
  const router = useRouter();
  const [form, setForm] = useState({ studentId: "", courseCode: "", enrollmentDate: "" });
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user?.role !== "Admin") router.push("/enrollments"); }); }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/enrollments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) router.push("/enrollments");
    else {
      const data = await res.json() as EnrollmentError;
      const prerequisites = data.missingPrerequisites?.length
        ? data.prerequisiteRule === "any"
          ? ` Complete one of these courses: ${data.missingPrerequisites.join(", ")}.`
          : ` Missing prerequisites: ${data.missingPrerequisites.join(", ")}.`
        : "";
      setError(`${data.error || "Failed to create enrollment."}${prerequisites}`);
    }
  }

  return (
    <div className="page" style={{ maxWidth: 560 }}>
      <div className="breadcrumb">
        <Link href="/enrollments" className="link">Dashboard / Enrollments</Link> / New
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Registration</span>
          <h1>New Enrollment</h1>
        </div>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 16 }}>{error}</p>}
      <form onSubmit={handleSubmit} className="panel panel-slim" style={{ padding: 32 }}>
        <div style={{ display: 'grid', gap: 20 }}>
          <div>
            <label>Student ID <span style={{ color: 'var(--crimson)' }}>*</span></label>
            <input type="text" value={form.studentId} onChange={e => setForm({ ...form, studentId: e.target.value })} className="input" required />
          </div>
          <div>
            <label>Course Code <span style={{ color: 'var(--crimson)' }}>*</span></label>
            <input type="text" value={form.courseCode} onChange={e => setForm({ ...form, courseCode: e.target.value })} className="input" required />
          </div>
          <div>
            <label>Enrollment Date <span style={{ color: 'var(--crimson)' }}>*</span></label>
            <input type="date" value={form.enrollmentDate} onChange={e => setForm({ ...form, enrollmentDate: e.target.value })} className="input" required />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
          <button type="submit" className="btn btn-primary">Enroll</button>
          <Link href="/enrollments" className="btn btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
