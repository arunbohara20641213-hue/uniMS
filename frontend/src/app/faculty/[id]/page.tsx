"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { Faculty } from "@/lib/types";

export default function FacultyDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [f, setF] = useState<Faculty | null>(null);
  const [role, setRole] = useState("");
  useEffect(() => { fetch(`/api/faculty/${id}`).then(r => r.json()).then(setF); }, [id]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function handleDelete() {
    if (!confirm("Delete this faculty member?")) return;
    if ((await fetch(`/api/faculty/${id}`, { method: "DELETE" })).ok) router.push("/faculty");
  }

  if (!f) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/faculty" className="link">Dashboard / Faculty</Link> / {id}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Human Resources</span>
          <h1>{f.name}</h1>
        </div>
        <div className="meta">ID: {f.id}</div>
      </div>
      <div className="panel panel-slim">
        <div className="detail-grid">
          {[
            { label: "ID", val: f.id }, { label: "Name", val: f.name },
            { label: "Employee ID", val: f.employeeId }, { label: "Department", val: f.department },
            { label: "Designation", val: f.designation }, { label: "Salary", val: `$${f.salary.toLocaleString()}` },
            { label: "Phone", val: f.phone || "—" }, { label: "Email", val: f.email || "—" },
          ].map(fi => (
            <div key={fi.label} className="field">
              <div className="label">{fi.label}</div>
              <div className="value">{fi.val}</div>
            </div>
          ))}
        </div>
        <div style={{ borderTop: '1px dashed var(--line)', marginTop: 20, paddingTop: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>Courses Taught</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {f.coursesTaught.length > 0
              ? f.coursesTaught.map(c => <Link key={c} href={`/courses/${c}`} className="pill navy">{c}</Link>)
              : <span style={{ fontSize: 13, opacity: 0.4 }}>None</span>}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <Link href="/faculty" className="btn btn-ghost">← Back</Link>
        {role === "Admin" && <button onClick={handleDelete} className="btn btn-danger">Delete</button>}
      </div>
    </div>
  );
}
