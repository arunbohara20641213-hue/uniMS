"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Student } from "@/lib/types";

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  useEffect(() => { fetch("/api/students").then(r => r.json()).then(setStudents); }, []);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (!d.user) router.push("/login"); if (d.user?.role === "Student") router.push("/"); setRole(d.user?.role || ""); }); }, [router]);

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Students
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Affairs</span>
          <h1>Students</h1>
        </div>
        {role === "Admin" && <Link href="/students/new" className="btn btn-primary">+ Add Student</Link>}
      </div>

      <div style={{ marginBottom: 20 }}>
        <input placeholder="Search by name or ID..." value={search} onChange={e => setSearch(e.target.value)} className="input" style={{ maxWidth: 400 }} />
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>Name</th><th>Roll</th><th>Department</th><th>Semester</th><th>CGPA</th></tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.id}>
                <td><Link href={`/students/${s.id}`} className="link">{s.id}</Link></td>
                <td className="who">{s.name}</td>
                <td className="meta">{s.rollNumber}</td>
                <td><span className="pill navy">{s.department}</span></td>
                <td>Sem {s.semester}</td>
                <td style={{ fontWeight: 500 }}>{s.cgpa.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No students found.</p>}
      </div>
    </div>
  );
}
