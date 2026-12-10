"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Course, Exam, Faculty } from "@/lib/types";

interface CurrentUser {
  role: string;
}

interface ErrorResponse {
  error?: string;
}

export default function ExamManagePage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [courseCode, setCourseCode] = useState("");
  const [examDate, setExamDate] = useState(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");
  const [room, setRoom] = useState("");
  const [invigilatorIds, setInvigilatorIds] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData() {
    const [courseResponse, facultyResponse, examResponse] = await Promise.all([
      fetch("/api/courses"), fetch("/api/faculty"), fetch("/api/exams"),
    ]);
    const payloads = await Promise.all([courseResponse.json(), facultyResponse.json(), examResponse.json()]);
    const failed = [courseResponse, facultyResponse, examResponse].findIndex((response) => !response.ok);
    if (failed >= 0) throw new Error((payloads[failed] as ErrorResponse).error ?? "Unable to load exam data.");
    setCourses(payloads[0] as Course[]);
    setFaculty(payloads[1] as Faculty[]);
    setExams(payloads[2] as Exam[]);
    setCourseCode((current) => current || (payloads[0] as Course[])[0]?.courseCode || "");
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then(async (data) => {
        if (!data.user) {
          router.push("/login");
          return;
        }
        if (data.user.role !== "Admin") {
          setError("Only administrators can manage the examination schedule.");
          return;
        }
        setUser(data.user);
        await loadData();
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load exam data."));
  }, [router]);

  async function saveExam(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(editingExamId ? `/api/exams/${editingExamId}` : "/api/exams", {
        method: editingExamId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseCode, examDate, startTime, endTime, room, invigilatorIds, announcement }),
      });
      const data = await response.json() as ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to save the exam.");
      setNotice(editingExamId ? "Examination updated." : "Examination scheduled and announced to enrolled students.");
      setEditingExamId(null);
      setRoom("");
      setAnnouncement("");
      setInvigilatorIds([]);
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save the exam.");
    } finally {
      setBusy(false);
    }
  }

  function editExam(exam: Exam) {
    setEditingExamId(exam.examId);
    setCourseCode(exam.courseCode);
    setExamDate(exam.examDate);
    setStartTime(exam.startTime);
    setEndTime(exam.endTime);
    setRoom(exam.room);
    setInvigilatorIds(exam.invigilatorIds);
    setAnnouncement(exam.announcement);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingExamId(null);
    setInvigilatorIds([]);
    setRoom("");
    setAnnouncement("");
  }

  async function deleteExam(examId: string) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/exams/${examId}`, { method: "DELETE" });
      const data = await response.json() as ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to remove the exam.");
      if (editingExamId === examId) cancelEdit();
      setNotice("Examination removed.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove the exam.");
    }
  }

  const orderedExams = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate) || a.startTime.localeCompare(b.startTime));
  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/exams" className="link">Examinations</Link> / Management</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Calendar</span>
          <h1>Examination management</h1>
        </div>
        <Link href="/exams" className="btn btn-ghost">Exam calendar</Link>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 16 }}>{error}</p>}
      {notice && <p role="status" style={{ color: "var(--evergreen)", marginBottom: 16 }}>{notice}</p>}
      {user?.role === "Admin" && (
        <section className="panel panel-slim" style={{ marginBottom: 24 }}>
          <h2>{editingExamId ? "Edit examination" : "Schedule an examination"}</h2>
          <form onSubmit={saveExam}>
            <div className="detail-grid">
              <div>
                <label htmlFor="exam-course">Course</label>
                <select id="exam-course" className="input" value={courseCode} onChange={(event) => setCourseCode(event.target.value)} required>
                  <option value="">Select a course</option>
                  {courses.map((course) => <option key={course.courseCode} value={course.courseCode}>{course.courseCode} — {course.title}</option>)}
                </select>
              </div>
              <div><label htmlFor="exam-date">Date</label><input id="exam-date" type="date" className="input" value={examDate} onChange={(event) => setExamDate(event.target.value)} required /></div>
              <div><label htmlFor="exam-start">Starts</label><input id="exam-start" type="time" className="input" value={startTime} onChange={(event) => setStartTime(event.target.value)} required /></div>
              <div><label htmlFor="exam-end">Ends</label><input id="exam-end" type="time" className="input" value={endTime} onChange={(event) => setEndTime(event.target.value)} required /></div>
              <div><label htmlFor="exam-room">Room</label><input id="exam-room" className="input" value={room} onChange={(event) => setRoom(event.target.value)} maxLength={40} required /></div>
              <div>
                <label htmlFor="exam-invigilators">Invigilators</label>
                <select id="exam-invigilators" className="input" multiple size={Math.min(5, Math.max(3, faculty.length))} value={invigilatorIds} onChange={(event) => setInvigilatorIds(Array.from(event.target.selectedOptions, (option) => option.value))}>
                  {faculty.map((member) => <option key={member.id} value={member.id}>{member.name} ({member.id})</option>)}
                </select>
              </div>
            </div>
            <label htmlFor="exam-announcement" style={{ marginTop: 14 }}>Announcement (optional)</label>
            <textarea id="exam-announcement" className="input" rows={3} maxLength={500} value={announcement} onChange={(event) => setAnnouncement(event.target.value)} placeholder="Instructions or information for enrolled students" />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button className="btn btn-primary" disabled={busy || !courseCode || invigilatorIds.length === 0}>
                {busy ? "Saving..." : editingExamId ? "Save changes" : "Schedule exam"}
              </button>
              {editingExamId && <button type="button" className="btn btn-ghost" onClick={cancelEdit}>Cancel</button>}
            </div>
          </form>
        </section>
      )}
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Date</th><th>Time</th><th>Course</th><th>Room</th><th>Invigilators</th><th>Announcement</th><th /></tr></thead>
          <tbody>
            {orderedExams.map((exam) => (
              <tr key={exam.examId}>
                <td>{exam.examDate}</td>
                <td className="mono">{exam.startTime}–{exam.endTime}</td>
                <td>{exam.courseCode}</td>
                <td>{exam.room}</td>
                <td>{exam.invigilatorIds.join(", ")}</td>
                <td>{exam.announcement || "—"}</td>
                <td style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => editExam(exam)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteExam(exam.examId)}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {exams.length === 0 && <p style={{ padding: 20, textAlign: "center", opacity: 0.5 }}>No exams scheduled yet.</p>}
      </div>
    </div>
  );
}
