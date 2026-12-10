"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Course, Faculty, FacultyAvailability, TimetableDay } from "@/lib/types";
import { TIMETABLE_DAYS } from "@/lib/types";

interface TimetableEntry {
  slotId: string;
  courseCode: string;
  courseTitle: string;
  facultyId: string;
  instructorName: string;
  day: TimetableDay;
  startTime: string;
  endTime: string;
  room: string;
}

interface CurrentUser {
  role: string;
  linkedId?: string;
}

interface ErrorResponse {
  error?: string;
}

export default function TimetableManagePage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [slots, setSlots] = useState<TimetableEntry[]>([]);
  const [availability, setAvailability] = useState<FacultyAvailability[]>([]);
  const [facultyId, setFacultyId] = useState("");
  const [day, setDay] = useState<TimetableDay>("Monday");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [courseCodes, setCourseCodes] = useState<string[]>([]);
  const [roomsText, setRoomsText] = useState("A-101, A-102");
  const [days, setDays] = useState<TimetableDay[]>(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const [windowStart, setWindowStart] = useState("09:00");
  const [windowEnd, setWindowEnd] = useState("17:00");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [stepMinutes, setStepMinutes] = useState(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData(currentUser?: CurrentUser) {
    const activeUser = currentUser ?? user;
    if (!activeUser) return;
    const requests: Promise<Response>[] = [
      fetch("/api/courses"),
      fetch("/api/timetable/slots"),
      fetch("/api/timetable/availability"),
    ];
    if (activeUser.role === "Admin") requests.push(fetch("/api/faculty"));
    const responses = await Promise.all(requests);
    const payloads = await Promise.all(responses.map((response) => response.json()));
    const failed = responses.findIndex((response) => !response.ok);
    if (failed >= 0) throw new Error((payloads[failed] as ErrorResponse).error ?? "Unable to load timetable data.");
    setCourses(payloads[0] as Course[]);
    setSlots(payloads[1] as TimetableEntry[]);
    setAvailability(payloads[2] as FacultyAvailability[]);
    if (activeUser.role === "Admin") {
      const members = payloads[3] as Faculty[];
      setFaculty(members);
      setFacultyId((current) => current || members[0]?.id || "");
    } else if (activeUser.linkedId) {
      setFacultyId(activeUser.linkedId);
    }
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then(async (data) => {
        if (!data.user) {
          router.push("/login");
          return;
        }
        if (data.user.role === "Student") {
          setError("Only administrators and faculty can manage timetable data.");
          return;
        }
        setUser(data.user);
        await loadData(data.user as CurrentUser);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load timetable data."));
  }, [router]);

  async function saveAvailability(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/timetable/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facultyId, day, startTime, endTime }),
      });
      const data = await response.json() as ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to save availability.");
      setNotice("Faculty availability saved.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save availability.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAvailability(availabilityId: string) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/timetable/availability/${availabilityId}`, { method: "DELETE" });
      const data = await response.json() as ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to remove availability.");
      setNotice("Availability removed.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove availability.");
    }
  }

  async function generateTimetable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/timetable/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseCodes,
          rooms: roomsText.split(",").map((room) => room.trim()),
          days,
          startTime: windowStart,
          endTime: windowEnd,
          durationMinutes,
          stepMinutes,
        }),
      });
      const data = await response.json() as ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to generate timetable.");
      setNotice("Weekly timetable generated without resource conflicts.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to generate timetable.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteSlot(slotId: string) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/timetable/slots/${slotId}`, { method: "DELETE" });
      const data = await response.json() as ErrorResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to remove timetable slot.");
      setNotice("Timetable slot removed.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove timetable slot.");
    }
  }

  function toggleDay(selectedDay: TimetableDay) {
    setDays((current) => current.includes(selectedDay)
      ? current.filter((entry) => entry !== selectedDay)
      : [...current, selectedDay]);
  }

  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/timetable" className="link">Timetable</Link> / Management</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Scheduling</span>
          <h1>Timetable management</h1>
        </div>
        <Link href="/timetable" className="btn btn-ghost">View timetable</Link>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 16 }}>{error}</p>}
      {notice && <p role="status" style={{ color: "var(--evergreen)", marginBottom: 16 }}>{notice}</p>}
      {(user?.role === "Faculty" || user?.role === "Admin") && (
        <section className="panel panel-slim" style={{ marginBottom: 24 }}>
          <h2>Faculty availability</h2>
          <form onSubmit={saveAvailability} className="detail-grid">
            {user.role === "Admin" && (
              <div>
                <label htmlFor="availability-faculty">Faculty member</label>
                <select id="availability-faculty" className="input" value={facultyId} onChange={(event) => setFacultyId(event.target.value)} required>
                  <option value="">Select faculty</option>
                  {faculty.map((member) => <option key={member.id} value={member.id}>{member.name} ({member.id})</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="availability-day">Weekday</label>
              <select id="availability-day" className="input" value={day} onChange={(event) => setDay(event.target.value as TimetableDay)}>
                {TIMETABLE_DAYS.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="availability-start">Available from</label>
              <input id="availability-start" className="input" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
            </div>
            <div>
              <label htmlFor="availability-end">Available until</label>
              <input id="availability-end" className="input" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} required />
            </div>
            <div style={{ alignSelf: "end" }}><button className="btn btn-primary" disabled={busy || !facultyId}>Save availability</button></div>
          </form>
          <div className="table-wrap" style={{ marginTop: 18 }}>
            <table className="data-table">
              <thead><tr><th>Faculty</th><th>Day</th><th>Available window</th><th /></tr></thead>
              <tbody>
                {availability.map((entry) => (
                  <tr key={entry.availabilityId}>
                    <td>{faculty.find((member) => member.id === entry.facultyId)?.name ?? entry.facultyId}</td>
                    <td>{entry.day}</td>
                    <td className="mono">{entry.startTime}–{entry.endTime}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={() => deleteAvailability(entry.availabilityId)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {availability.length === 0 && <p style={{ padding: 18, textAlign: "center", opacity: 0.5 }}>No availability windows recorded.</p>}
          </div>
        </section>
      )}
      {user?.role === "Admin" && (
        <section className="panel panel-slim" style={{ marginBottom: 24 }}>
          <h2>Generate a weekly timetable</h2>
          <p style={{ marginBottom: 16, opacity: 0.65, fontSize: 13 }}>
            One weekly meeting per selected course. Generation respects assigned instructors, their availability, rooms, and active student enrollments.
          </p>
          <form onSubmit={generateTimetable}>
            <label htmlFor="timetable-courses">Courses (select one or more)</label>
            <select
              id="timetable-courses"
              className="input"
              multiple
              size={Math.min(6, Math.max(3, courses.length))}
              value={courseCodes}
              onChange={(event) => setCourseCodes(Array.from(event.target.selectedOptions, (option) => option.value))}
            >
              {courses.map((course) => <option key={course.courseCode} value={course.courseCode}>{course.courseCode} — {course.title}</option>)}
            </select>
            <div className="detail-grid" style={{ marginTop: 16 }}>
              <div>
                <label htmlFor="timetable-rooms">Classrooms (comma-separated)</label>
                <input id="timetable-rooms" className="input" value={roomsText} onChange={(event) => setRoomsText(event.target.value)} required />
              </div>
              <div>
                <label>Meeting days</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 8 }}>
                  {TIMETABLE_DAYS.map((entry) => (
                    <label key={entry} style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 0 }}>
                      <input type="checkbox" checked={days.includes(entry)} onChange={() => toggleDay(entry)} />
                      {entry.slice(0, 3)}
                    </label>
                  ))}
                </div>
              </div>
              <div><label htmlFor="window-start">Earliest start</label><input id="window-start" type="time" className="input" value={windowStart} onChange={(event) => setWindowStart(event.target.value)} required /></div>
              <div><label htmlFor="window-end">Latest finish</label><input id="window-end" type="time" className="input" value={windowEnd} onChange={(event) => setWindowEnd(event.target.value)} required /></div>
              <div><label htmlFor="class-duration">Meeting length (minutes)</label><input id="class-duration" type="number" min={30} max={180} step={15} className="input" value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} required /></div>
              <div><label htmlFor="search-step">Search interval (minutes)</label><input id="search-step" type="number" min={15} max={120} step={15} className="input" value={stepMinutes} onChange={(event) => setStepMinutes(Number(event.target.value))} required /></div>
            </div>
            <button className="btn btn-primary" disabled={busy || courseCodes.length === 0 || days.length === 0} style={{ marginTop: 16 }}>
              {busy ? "Generating..." : "Generate timetable"}
            </button>
          </form>
        </section>
      )}
      <section>
        <h2 style={{ fontFamily: "Fraunces, serif", fontSize: 20, marginBottom: 14 }}>Scheduled courses</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Day</th><th>Time</th><th>Course</th><th>Instructor</th><th>Room</th>{user?.role === "Admin" && <th />}</tr></thead>
            <tbody>
              {slots.map((slot) => (
                <tr key={slot.slotId}>
                  <td>{slot.day}</td>
                  <td className="mono">{slot.startTime}–{slot.endTime}</td>
                  <td>{slot.courseCode} — {slot.courseTitle}</td>
                  <td>{slot.instructorName}</td>
                  <td>{slot.room}</td>
                  {user?.role === "Admin" && <td><button className="btn btn-danger btn-sm" onClick={() => deleteSlot(slot.slotId)}>Remove</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
          {slots.length === 0 && <p style={{ padding: 18, textAlign: "center", opacity: 0.5 }}>No courses are scheduled.</p>}
        </div>
      </section>
    </div>
  );
}
