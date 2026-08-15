"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Faculty } from "@/lib/types";

export default function FacultyPage() {
  const router = useRouter();
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  useEffect(() => { fetch("/api/faculty").then(r => r.json()).then(setFaculty); }, []);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (!d.user) router.push("/login"); if (d.user?.role === "Student") router.push("/"); setRole(d.user?.role || ""); }); }, [router]);
  const f = faculty.filter(x => x.name.toLowerCase().includes(q.toLowerCase()) || x.id.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Faculty
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Human Resources</span>
          <h1>Faculty</h1>
        </div>
        {role === "Admin" && <Link href="/faculty/new" className="btn btn-primary">+ Add Faculty</Link>}
      </div>
      <input placeholder="Search by name or ID..." value={q} onChange={e => setQ(e.target.value)} className="input" style={{ maxWidth: 400, marginBottom: 20 }} />
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>ID</th><th>Name</th><th>Emp ID</th><th>Department</th><th>Designation</th><th>Salary</th></tr></thead>
          <tbody>
            {f.map(x => (
              <tr key={x.id}>
                <td><Link href={`/faculty/${x.id}`} className="link">{x.id}</Link></td>
                <td className="who">{x.name}</td>
                <td className="meta">{x.employeeId}</td>
                <td><span className="pill navy">{x.department}</span></td>
                <td>{x.designation}</td>
                <td style={{ fontWeight: 500 }}>${x.salary.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {f.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No faculty found.</p>}
      </div>
    </div>
  );
}
