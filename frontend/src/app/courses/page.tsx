"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Course } from "@/lib/types";

export default function CoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  useEffect(() => { fetch("/api/courses").then(r => r.json()).then(setCourses); }, []);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (!d.user) router.push("/login"); setRole(d.user?.role || ""); }); }, [router]);
  const f = courses.filter(x => x.title.toLowerCase().includes(q.toLowerCase()) || x.courseCode.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Courses
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Catalog</span>
          <h1>Courses</h1>
        </div>
        {role === "Admin" && <Link href="/courses/new" className="btn btn-primary">+ Add Course</Link>}
      </div>
      <input placeholder="Search by code or title..." value={q} onChange={e => setQ(e.target.value)} className="input" style={{ maxWidth: 400, marginBottom: 20 }} />
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Code</th><th>Title</th><th>Credits</th><th>Department</th><th>Enrolled</th><th>Instructor</th></tr></thead>
          <tbody>
            {f.map(c => {
              const pct = Math.round((c.enrolledStudents.length / c.maxCapacity) * 100);
              return (
                <tr key={c.courseCode}>
                  <td><Link href={`/courses/${c.courseCode}`} className="link">{c.courseCode}</Link></td>
                  <td className="who">{c.title}</td>
                  <td>{c.credits}</td>
                  <td><span className="pill navy">{c.department}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 64, height: 6, borderRadius: 3, background: 'var(--line)', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', borderRadius: 3,
                          background: pct >= 90 ? 'var(--crimson)' : pct >= 75 ? 'var(--gold)' : 'var(--evergreen)',
                          width: `${pct}%`
                        }} />
                      </div>
                      <span className="meta">{c.enrolledStudents.length}/{c.maxCapacity}</span>
                    </div>
                  </td>
                  <td className="meta">{c.instructorId || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {f.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No courses found.</p>}
      </div>
    </div>
  );
}
