"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AcademicTranscript } from "@/lib/transcript";
import type { Student } from "@/lib/types";

interface CurrentUser {
  role: string;
  linkedId: string;
}

interface ErrorResponse {
  error?: string;
}

export default function TranscriptPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentId, setStudentId] = useState("");
  const [transcript, setTranscript] = useState<AcademicTranscript | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadTranscript(id: string) {
    setError("");
    setTranscript(null);
    setStudentId(id);
    const response = await fetch(`/api/transcripts/${encodeURIComponent(id)}`);
    const data = await response.json() as AcademicTranscript | ErrorResponse;
    if (!response.ok) throw new Error((data as ErrorResponse).error ?? "Unable to load transcript.");
    setTranscript(data as AcademicTranscript);
  }

  useEffect(() => {
    async function initialize() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();
        if (!data.user) {
          router.push("/login");
          return;
        }
        const currentUser = data.user as CurrentUser;
        setUser(currentUser);
        if (currentUser.role === "Student" && currentUser.linkedId) {
          await loadTranscript(currentUser.linkedId);
          return;
        }
        if (currentUser.role === "Admin") {
          const studentsResponse = await fetch("/api/students");
          if (!studentsResponse.ok) throw new Error("Unable to load student records.");
          const studentList = await studentsResponse.json() as Student[];
          setStudents(studentList);
          if (studentList[0]) await loadTranscript(studentList[0].id);
          return;
        }
        setError(currentUser.role === "Student"
          ? "Your account is not linked to a student record."
          : "Only students and administrators can view transcripts.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Unable to load transcript.");
      } finally {
        setLoading(false);
      }
    }
    void initialize();
  }, [router]);

  async function selectStudent(id: string) {
    try {
      await loadTranscript(id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load transcript.");
    }
  }

  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/" className="link">Dashboard</Link> / Academic transcript</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Records</span>
          <h1>Academic transcript</h1>
        </div>
        {studentId && transcript && (
          <a className="btn btn-primary" href={`/api/transcripts/${encodeURIComponent(studentId)}/pdf`}>
            Download PDF
          </a>
        )}
      </div>

      {user?.role === "Admin" && (
        <div style={{ maxWidth: 420, marginBottom: 20 }}>
          <label htmlFor="transcript-student">Student</label>
          <select
            id="transcript-student"
            className="input"
            value={studentId}
            onChange={(event) => void selectStudent(event.target.value)}
          >
            <option value="">Select a student</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>{student.name} ({student.rollNumber})</option>
            ))}
          </select>
        </div>
      )}

      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 20 }}>{error}</p>}
      {loading && <p role="status">Loading transcript...</p>}
      {!loading && !error && !transcript && <p>No student transcript is available.</p>}

      {transcript && (
        <>
          <section className="panel panel-slim" style={{ marginBottom: 20 }}>
            <div className="detail-grid">
              <div><span className="label">Student</span><strong>{transcript.student.name}</strong></div>
              <div><span className="label">Roll number</span><strong>{transcript.student.rollNumber}</strong></div>
              <div><span className="label">Department</span><strong>{transcript.student.department}</strong></div>
              <div><span className="label">Current semester</span><strong>{transcript.student.semester}</strong></div>
              <div><span className="label">Cumulative GPA</span><strong>{transcript.cumulativeGpa?.toFixed(2) ?? "N/A"}</strong></div>
              <div><span className="label">Credits earned</span><strong>{transcript.earnedCredits}</strong></div>
            </div>
          </section>

          {transcript.unverifiedRecordCount > 0 && (
            <p role="status" style={{ marginBottom: 16, color: "var(--crimson)" }}>
              {transcript.unverifiedRecordCount} academic record(s) need review and are excluded from GPA calculations.
            </p>
          )}

          {transcript.terms.map((term) => (
            <section key={term.name} className="panel panel-slim" style={{ marginBottom: 18 }}>
              <div className="page-head" style={{ marginBottom: 14 }}>
                <h2>{term.name}</h2>
                <span className="pill">Term GPA: {term.gpa?.toFixed(2) ?? "N/A"} · {term.earnedCredits} credits</span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Course</th><th>Credits</th><th>Grade</th><th>Percentage</th><th>Status</th></tr></thead>
                  <tbody>
                    {term.entries.map((entry) => (
                      <tr key={entry.enrollmentId}>
                        <td><strong>{entry.courseCode}</strong><br />{entry.courseTitle}</td>
                        <td>{entry.credits}</td>
                        <td>{entry.letterGrade ?? "—"}</td>
                        <td>{entry.percentage === null ? "—" : `${entry.percentage.toFixed(1)}%`}</td>
                        <td>{entry.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          {transcript.terms.length === 0 && <p>No enrollment records are available for this student.</p>}
        </>
      )}
    </div>
  );
}
