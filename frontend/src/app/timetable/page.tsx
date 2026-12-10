"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TimetableDay } from "@/lib/types";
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
}

export default function TimetablePage() {
  const router = useRouter();
  const [slots, setSlots] = useState<TimetableEntry[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/timetable/slots")])
      .then(async ([userResponse, slotsResponse]) => {
        const [userData, slotData] = await Promise.all([userResponse.json(), slotsResponse.json()]);
        if (!userData.user) {
          router.push("/login");
          return;
        }
        setUser(userData.user);
        if (!slotsResponse.ok) throw new Error(slotData.error ?? "Unable to load the timetable.");
        setSlots(slotData as TimetableEntry[]);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load the timetable."));
  }, [router]);

  const orderedSlots = [...slots].sort((a, b) =>
    TIMETABLE_DAYS.indexOf(a.day) - TIMETABLE_DAYS.indexOf(b.day)
    || a.startTime.localeCompare(b.startTime),
  );

  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/" className="link">Dashboard</Link> / Timetable</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Weekly Schedule</span>
          <h1>My timetable</h1>
        </div>
        {(user?.role === "Admin" || user?.role === "Faculty")
          && <Link href="/timetable/manage" className="btn btn-primary">Manage timetable</Link>}
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 20 }}>{error}</p>}
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Day</th><th>Time</th><th>Course</th><th>Instructor</th><th>Classroom</th></tr></thead>
          <tbody>
            {orderedSlots.map((slot) => (
              <tr key={slot.slotId}>
                <td><span className="pill navy">{slot.day}</span></td>
                <td className="mono">{slot.startTime}–{slot.endTime}</td>
                <td><strong>{slot.courseCode}</strong><br /><span className="meta">{slot.courseTitle}</span></td>
                <td>{slot.instructorName}</td>
                <td>{slot.room}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!error && slots.length === 0 && <p style={{ padding: 24, textAlign: "center", opacity: 0.5 }}>No timetable entries are available for your courses.</p>}
      </div>
    </div>
  );
}
