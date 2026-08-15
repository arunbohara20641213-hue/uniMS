"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { Department } from "@/lib/types";

export default function DepartmentDetail() {
  const { name } = useParams<{ name: string }>();
  const router = useRouter();
  const [d, setD] = useState<Department | null>(null);
  const [role, setRole] = useState("");
  useEffect(() => { fetch(`/api/departments/${encodeURIComponent(name)}`).then(r => r.json()).then(setD); }, [name]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function handleDelete() {
    if (!confirm("Delete this department?")) return;
    if ((await fetch(`/api/departments/${encodeURIComponent(name)}`, { method: "DELETE" })).ok) router.push("/departments");
  }

  if (!d) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="breadcrumb">
        <Link href="/departments" className="link">Dashboard / Departments</Link> / {name}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Organization</span>
          <h1>{d.name}</h1>
        </div>
        <div className="meta">Department</div>
      </div>
      <div className="panel panel-slim" style={{ marginBottom: 24 }}>
        <div className="field">
          <div className="label">Head of Department</div>
          <div className="value">{d.hodId || <span style={{ opacity: 0.3, fontStyle: 'italic' }}>Not assigned</span>}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {[
          { label: "Courses", items: d.courses, href: (c: string) => `/courses/${c}` },
          { label: "Faculty", items: d.facultyIds, href: (f: string) => `/faculty/${f}` },
          { label: "Students", items: d.studentIds, href: (s: string) => `/students/${s}` },
        ].map(s => (
          <div key={s.label} className="panel panel-slim" style={{ padding: 20 }}>
            <div className="label" style={{ marginBottom: 8 }}>{s.label}</div>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600 }}>{s.items.length}</div>
            <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {s.items.slice(0, 5).map(i => (
                <Link key={i} href={s.href(i)} className="pill navy" style={{ fontSize: 10.5 }}>{i}</Link>
              ))}
              {s.items.length > 5 && <span style={{ fontSize: 11, opacity: 0.4 }}>+{s.items.length - 5} more</span>}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <Link href="/departments" className="btn btn-ghost">← Back</Link>
        {role === "Admin" && <button onClick={handleDelete} className="btn btn-danger">Delete</button>}
      </div>
    </div>
  );
}
