"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DashboardStats } from "@/lib/types";

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; name: string; role: string; linkedId: string } | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [studentData, setStudentData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) { router.push("/login"); return; }
        setUser(d.user);
      });
  }, [router]);

  useEffect(() => {
    if (!user) return;
    if (user.role === "Student") {
      Promise.all([
        fetch(`/api/students/${user.linkedId}`).then((r) => r.json()).catch(() => null),
        fetch("/api/enrollments").then((r) => r.json()).catch(() => []),
        fetch("/api/gradebooks").then((r) => r.json()).catch(() => []),
        fetch("/api/attendance").then((r) => r.json()).catch(() => []),
        fetch(`/api/fees/${user.linkedId}`).then((r) => r.json()).catch(() => null),
      ]).then(([student, enrollments, gradebooks, attendance, fees]) => {
        const myEnrollments = (enrollments as any[]).filter((e: any) => e.studentId === user.linkedId);
        const myGradebooks = (gradebooks as any[]).filter((g: any) =>
          myEnrollments.some((e: any) => e.enrollmentId === g.enrollmentId)
        );
        const myAttendance = (attendance as any[]).filter((a: any) =>
          myEnrollments.some((e: any) => e.enrollmentId === a.enrollmentId)
        );
        setStudentData({ student, enrollments: myEnrollments, gradebooks: myGradebooks, attendance: myAttendance, fees });
      });
    } else {
      fetch("/api/dashboard").then((r) => r.json()).then(setStats);
    }
  }, [user]);

  if (!user) return null;

  // ─── Student Dashboard ───
  if (user.role === "Student") {
    const sd = studentData;
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <span className="eyebrow">Student Portal</span>
            <h1>Welcome, {user.name}</h1>
          </div>
          <div className="meta">{sd?.student?.department || ""}</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 32 }}>
          <Link href="/courses" className="panel panel-slim" style={{ display: "block", textDecoration: "none", color: "inherit", padding: 24 }}>
            <div className="label" style={{ justifyContent: "center", marginBottom: 4 }}>Enrolled Courses</div>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 32, fontWeight: 600, textAlign: "center" }}>
              {sd?.enrollments?.length ?? "—"}
            </div>
          </Link>
          <div className="panel panel-slim" style={{ padding: 24 }}>
            <div className="label" style={{ justifyContent: "center", marginBottom: 4 }}>Current CGPA</div>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 32, fontWeight: 600, textAlign: "center", color: "var(--navy)" }}>
              {sd?.student?.cgpa?.toFixed(2) ?? "—"}
            </div>
          </div>
        </div>

        <div className="lower" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 32 }}>
          <div className="panel">
            <h2>My Courses</h2>
            {sd?.enrollments?.length > 0 ? sd.enrollments.slice(0, 5).map((e: any) => {
              const gb = sd.gradebooks?.find((g: any) => g.enrollmentId === e.enrollmentId);
              return (
                <Link key={e.enrollmentId} href={`/courses/${e.courseCode}`} className="row" style={{ textDecoration: "none", color: "inherit" }}>
                  <span className="who">{e.courseCode}</span>
                  <span className="meta">{gb?.finalized ? gb.finalGrade.letterGrade : gb ? "In progress" : "—"}</span>
                </Link>
              );
            }) : (
              <div className="row"><span className="meta">Not enrolled in any courses</span></div>
            )}
            <Link href="/courses" className="link" style={{ display: "block", marginTop: 8, fontSize: 12.5 }}>View all →</Link>
          </div>

          <div className="panel">
            <h2>Attendance</h2>
            {sd?.attendance?.length > 0 ? sd.attendance.slice(0, 5).map((a: any) => {
              const present = a.records.filter((r: any) => r.status === 0).length;
              const total = a.records.length;
              const pct = total > 0 ? ((present / total) * 100).toFixed(1) : "—";
              return (
                <Link key={a.enrollmentId} href={`/attendance/${a.enrollmentId}`} className="row" style={{ textDecoration: "none", color: "inherit" }}>
                  <span className="who">{a.enrollmentId}</span>
                  <span className={`pill ${total > 0 && present / total < 0.75 ? "warn" : ""}`}>{pct}%</span>
                </Link>
              );
            }) : (
              <div className="row"><span className="meta">No attendance records</span></div>
            )}
            <Link href="/attendance" className="link" style={{ display: "block", marginTop: 8, fontSize: 12.5 }}>View all →</Link>
          </div>
        </div>

        <div className="lower" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          <div className="panel">
            <h2>GradeBooks</h2>
            {sd?.gradebooks?.length > 0 ? sd.gradebooks.slice(0, 5).map((g: any) => (
              <Link key={g.enrollmentId} href={`/gradebooks/${g.enrollmentId}`} className="row" style={{ textDecoration: "none", color: "inherit" }}>
                <span className="who">{g.enrollmentId}</span>
                <span className={`pill ${g.finalized ? "" : "gold"}`}>
                  {g.finalized ? g.finalGrade.letterGrade : "In progress"}
                </span>
              </Link>
            )) : (
              <div className="row"><span className="meta">No grade records</span></div>
            )}
            <Link href="/gradebooks" className="link" style={{ display: "block", marginTop: 8, fontSize: 12.5 }}>View all →</Link>
          </div>

          <div className="panel">
            <h2>Fee Account</h2>
            {sd?.fees ? (
              <>
                <div className="row">
                  <span className="who">Total Due</span>
                  <span style={{ fontWeight: 500 }}>${sd.fees.totalDue?.toLocaleString() ?? "—"}</span>
                </div>
                <div className="row">
                  <span className="who">Paid</span>
                  <span style={{ fontWeight: 500, color: "var(--evergreen)" }}>${sd.fees.totalPaid?.toLocaleString() ?? "—"}</span>
                </div>
                <div className="row">
                  <span className="who">Balance</span>
                  <span style={{ fontWeight: 500, color: (sd.fees.balance ?? 0) > 0.001 ? "var(--crimson)" : "var(--evergreen)" }}>
                    {sd.fees.balance <= 0.001 ? "PAID" : `$${sd.fees.balance?.toLocaleString()}`}
                  </span>
                </div>
              </>
            ) : (
              <div className="row"><span className="meta">No fee account</span></div>
            )}
            <Link href="/fees" className="link" style={{ display: "block", marginTop: 8, fontSize: 12.5 }}>View details →</Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Admin / Faculty Dashboard ───
  const items = [
    { code: "REG—01", label: "Students", value: stats?.totalStudents, cls: "navy" },
    { code: "REG—02", label: "Faculty", value: stats?.totalFaculty, cls: "navy" },
    { code: "REG—03", label: "Courses", value: stats?.totalCourses, cls: "gold" },
    { code: "REG—04", label: "Enrollments", value: stats?.totalEnrollments, cls: "gold" },
    { code: "REG—05", label: "Departments", value: stats?.totalDepartments, cls: "navy" },
    { code: "REG—06", label: "Low Attendance", value: stats?.lowAttendance, cls: "alert", flag: "Watch" },
    { code: "REG—07", label: "Outstanding Fees", value: stats?.outstandingFees, cls: "alert", flag: "Watch" },
    { code: "REG—08", label: "Pending Grades", value: stats?.pendingGrades, cls: "alert", flag: "Watch" },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">Registrar overview</span>
          <h1>Dashboard</h1>
        </div>
        <div className="meta">Fall 2026 · Week 6</div>
      </div>

      <div className="grid-4">
        {items.map((i) => (
          <Link
            key={i.code}
            href={`/${i.label.toLowerCase().replace(/\s+/g, "") === "lowattendance" ? "attendance" : i.label.toLowerCase().replace(/\s+/g, "") === "outstandingfees" ? "fees" : i.label.toLowerCase().replace(/\s+/g, "") === "pendinggrades" ? "gradebooks" : i.label.toLowerCase()}`}
            className={`stat ${i.cls}`}
            style={{ display: "block", textDecoration: "none", color: "inherit" }}
          >
            <span className="code">{i.code}</span>
            <span className="num">{i.value ?? "—"}</span>
            <div className="label">
              {i.label}
              {i.flag && <span className="flag">{i.flag}</span>}
            </div>
          </Link>
        ))}
      </div>

      <div className="lower" style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 24 }}>
        <div className="panel">
          <h2>Recent activity</h2>
          <div className="row">
            <span className="who">No records yet</span>
            <span className="meta">Activity will appear once data is added</span>
          </div>
        </div>
        <div className="panel actions" style={{ paddingBottom: 10 }}>
          <h2>Quick actions</h2>
          {[
            { href: "/students/new", label: "Add a student" },
            { href: "/courses/new", label: "Create a course" },
            { href: "/attendance", label: "Record attendance" },
            { href: "/fees", label: "Issue a fee invoice" },
          ].map((a) => (
            <Link
              key={a.href}
              href={a.href}
              style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "13px 0", borderBottom: "1px dashed var(--line)", fontSize: 13.5, fontWeight: 500,
                transition: "opacity .15s", textDecoration: "none", color: "inherit",
              }}
            >
              <span>{a.label}</span>
              <span className="arrow" style={{ fontFamily: "'IBM Plex Mono', monospace", color: "var(--gold)" }}>→</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
