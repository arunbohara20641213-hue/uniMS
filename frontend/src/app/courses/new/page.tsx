"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewCourse() {
  const router = useRouter();
  const [form, setForm] = useState({ courseCode: "", title: "", credits: 3, department: "", maxCapacity: 50 });
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user?.role !== "Admin") router.push("/courses"); }); }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) router.push("/courses");
    else alert("Failed. Duplicate code?");
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/courses" className="link">Dashboard / Courses</Link> / New
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Catalog</span>
          <h1>Add Course</h1>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="panel panel-slim" style={{ padding: 32 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {[{ label: "Course Code", key: "courseCode" }, { label: "Title", key: "title" }, { label: "Department", key: "department" }].map(f => (
            <div key={f.key}>
              <label>{f.label} <span style={{ color: 'var(--crimson)' }}>*</span></label>
              <input type="text" value={(form as any)[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} className="input" required />
            </div>
          ))}
          <div>
            <label>Credits</label>
            <input type="number" min={1} max={6} value={form.credits} onChange={e => setForm({ ...form, credits: Number(e.target.value) })} className="input" />
          </div>
          <div>
            <label>Max Capacity</label>
            <input type="number" min={1} value={form.maxCapacity} onChange={e => setForm({ ...form, maxCapacity: Number(e.target.value) })} className="input" />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
          <button type="submit" className="btn btn-primary">Save Course</button>
          <Link href="/courses" className="btn btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
