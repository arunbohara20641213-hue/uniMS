"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Department } from "@/lib/types";

export default function DepartmentsPage() {
  const router = useRouter();
  const [depts, setDepts] = useState<Department[]>([]);
  const [role, setRole] = useState("");
  useEffect(() => { fetch("/api/departments").then(r => r.json()).then(setDepts); }, []);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (!d.user) router.push("/login"); if (d.user?.role === "Student") router.push("/"); setRole(d.user?.role || ""); }); }, [router]);
  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Departments
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Organization</span>
          <h1>Departments</h1>
        </div>
        {role === "Admin" && <Link href="/departments/new" className="btn btn-primary">+ Add Department</Link>}
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Name</th><th>HOD</th><th>Courses</th><th>Faculty</th><th>Students</th></tr></thead>
          <tbody>
            {depts.map(d => (
              <tr key={d.name}>
                <td><Link href={`/departments/${encodeURIComponent(d.name)}`} className="link">{d.name}</Link></td>
                <td className="meta">{d.hodId || <span style={{ opacity: 0.3, fontStyle: 'italic' }}>Not assigned</span>}</td>
                <td><span className="pill navy">{d.courses.length} courses</span></td>
                <td><span className="pill gold">{d.facultyIds.length} faculty</span></td>
                <td><span className="pill" style={{ background: 'rgba(61,90,68,0.12)', color: 'var(--evergreen)' }}>{d.studentIds.length} students</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {depts.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No departments found.</p>}
      </div>
    </div>
  );
}
