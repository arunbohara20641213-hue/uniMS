"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewDepartment() {
  const router = useRouter();
  const [name, setName] = useState("");
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user?.role !== "Admin") router.push("/departments"); }); }, [router]);
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/departments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    if (res.ok) router.push("/departments"); else alert("Duplicate name?");
  }
  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/departments" className="link">Dashboard / Departments</Link> / New
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Organization</span>
          <h1>Add Department</h1>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="panel panel-slim" style={{ padding: 32 }}>
        <div>
          <label>Department Name <span style={{ color: 'var(--crimson)' }}>*</span></label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} className="input" required />
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
          <button type="submit" className="btn btn-primary">Save</button>
          <Link href="/departments" className="btn btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
