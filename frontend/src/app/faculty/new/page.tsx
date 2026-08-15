"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewFaculty() {
  const router = useRouter();
  const [form, setForm] = useState({ id: "", name: "", phone: "", email: "", address: "", dateOfBirth: "", employeeId: "", department: "", designation: "", salary: 0 });
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user?.role !== "Admin") router.push("/faculty"); }); }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/faculty", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) router.push("/faculty");
    else alert("Failed. Duplicate ID?");
  }

  const fields = [
    { label: "ID", key: "id", req: true }, { label: "Name", key: "name", req: true },
    { label: "Phone", key: "phone" }, { label: "Email", key: "email", type: "email" },
    { label: "Address", key: "address" }, { label: "DOB", key: "dateOfBirth", type: "date" },
    { label: "Employee ID", key: "employeeId", req: true }, { label: "Department", key: "department", req: true },
    { label: "Designation", key: "designation", req: true },
  ];

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/faculty" className="link">Dashboard / Faculty</Link> / New
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Human Resources</span>
          <h1>Add Faculty</h1>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="panel panel-slim" style={{ padding: 32 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {fields.map(f => (
            <div key={f.key}>
              <label>{f.label} {f.req && <span style={{ color: 'var(--crimson)' }}>*</span>}</label>
              <input type={f.type || "text"} value={(form as any)[f.key]}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })} className="input" required={f.req} />
            </div>
          ))}
          <div>
            <label>Salary</label>
            <input type="number" value={form.salary} onChange={e => setForm({ ...form, salary: Number(e.target.value) })} className="input" />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
          <button type="submit" className="btn btn-primary">Save Faculty</button>
          <Link href="/faculty" className="btn btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
