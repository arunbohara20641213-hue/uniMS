"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewStudent() {
  const router = useRouter();
  const [form, setForm] = useState({ id: "", name: "", phone: "", email: "", address: "", dateOfBirth: "", rollNumber: "", department: "", semester: 1 });
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user?.role !== "Admin") router.push("/students"); }); }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/students", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) router.push("/students");
    else alert("Failed. Duplicate ID?");
  }

  const fields = [
    { label: "ID", key: "id", required: true },
    { label: "Name", key: "name", required: true },
    { label: "Phone", key: "phone" },
    { label: "Email", key: "email", type: "email" },
    { label: "Address", key: "address" },
    { label: "Date of Birth", key: "dateOfBirth", type: "date" },
    { label: "Roll Number", key: "rollNumber", required: true },
    { label: "Department", key: "department", required: true },
  ];

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/students" className="link">Dashboard / Students</Link> / New
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Affairs</span>
          <h1>Add Student</h1>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="panel panel-slim" style={{ padding: 32 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {fields.map(f => (
            <div key={f.key}>
              <label>{f.label} {f.required && <span style={{ color: 'var(--crimson)' }}>*</span>}</label>
              <input type={f.type || "text"} value={(form as any)[f.key]}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                className="input" required={f.required} />
            </div>
          ))}
          <div>
            <label>Semester</label>
            <input type="number" min={1} value={form.semester}
              onChange={e => setForm({ ...form, semester: Number(e.target.value) })} className="input" />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
          <button type="submit" className="btn btn-primary">Save Student</button>
          <Link href="/students" className="btn btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
