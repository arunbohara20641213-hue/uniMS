"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Exam } from "@/lib/types";

interface CurrentUser {
  role: string;
}

export default function ExamsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/exams")])
      .then(async ([userResponse, examsResponse]) => {
        const [userData, examData] = await Promise.all([userResponse.json(), examsResponse.json()]);
        if (!userData.user) {
          router.push("/login");
          return;
        }
        setUser(userData.user);
        if (!examsResponse.ok) throw new Error(examData.error ?? "Unable to load examination schedule.");
        setExams(examData as Exam[]);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load examination schedule."));
  }, [router]);

  const orderedExams = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate) || a.startTime.localeCompare(b.startTime));
  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/" className="link">Dashboard</Link> / Examinations</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Calendar</span>
          <h1>Examinations</h1>
        </div>
        {user?.role === "Admin" && <Link href="/exams/manage" className="btn btn-primary">Manage exams</Link>}
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 20 }}>{error}</p>}
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Date</th><th>Time</th><th>Course</th><th>Room</th><th>Invigilators</th><th>Announcement</th></tr></thead>
          <tbody>
            {orderedExams.map((exam) => (
              <tr key={exam.examId}>
                <td>{new Date(`${exam.examDate}T00:00:00`).toLocaleDateString()}</td>
                <td className="mono">{exam.startTime}–{exam.endTime}</td>
                <td><strong>{exam.courseCode}</strong></td>
                <td>{exam.room}</td>
                <td>{exam.invigilatorIds.join(", ")}</td>
                <td>{exam.announcement || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!error && exams.length === 0 && (
          <p style={{ padding: 24, textAlign: "center", opacity: 0.5 }}>No examinations are scheduled for your courses.</p>
        )}
      </div>
    </div>
  );
}
