"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Enrollment } from "@/lib/types";
import { EnrollmentStatus } from "@/lib/types";

export default function EnrollmentsPage() {
  const router = useRouter();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [role, setRole] = useState("");
  useEffect(() => { fetch("/api/enrollments").then(r => r.json()).then(setEnrollments); }, []);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (!d.user) router.push("/login"); if (d.user?.role === "Student") router.push("/"); setRole(d.user?.role || ""); }); }, [router]);

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Enrollments
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Registration</span>
          <h1>Enrollments</h1>
        </div>
        {role === "Admin" && <Link href="/enrollments/new" className="btn btn-primary">+ New Enrollment</Link>}
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Enroll ID</th><th>Student</th><th>Course</th><th>Date</th><th>Grade</th><th>Status</th></tr></thead>
          <tbody>
            {enrollments.map(e => (
              <tr key={e.enrollmentId}>
                <td><Link href={`/enrollments/${e.enrollmentId}`} className="link">{e.enrollmentId}</Link></td>
                <td className="who">{e.studentId}</td>
                <td><Link href={`/courses/${e.courseCode}`} className="link">{e.courseCode}</Link></td>
                <td className="meta">{e.enrollmentDate}</td>
                <td>{e.grade ? <span className="pill navy">{e.grade}</span> : <span style={{ opacity: 0.3 }}>—</span>}</td>
                <td>{e.status === EnrollmentStatus.Active ? <span className="pill">Active</span> : e.status === EnrollmentStatus.Dropped ? <span className="pill warn">Dropped</span> : <span className="pill navy">Completed</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {enrollments.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No enrollments found.</p>}
      </div>
    </div>
  );
}
