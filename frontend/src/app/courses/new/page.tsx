"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Course } from "@/lib/types";

export default function NewCourse() {
  const router = useRouter();
  const [form, setForm] = useState({ courseCode: "", title: "", credits: 3, department: "", maxCapacity: 50 });
  const [courses, setCourses] = useState<Course[]>([]);
  const [prerequisites, setPrerequisites] = useState<string[]>([]);
  const [prerequisiteRule, setPrerequisiteRule] = useState<"all" | "any">("all");
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user?.role !== "Admin") router.push("/courses"); }); }, [router]);
  useEffect(() => {
    fetch("/api/courses")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load prerequisite courses.");
        setCourses(await response.json() as Course[]);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load prerequisite courses."));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, prerequisites, prerequisiteRule }),
      });
      if (res.ok) {
        router.push("/courses");
        return;
      }
      const data = await res.json() as { error?: string };
      setError(data.error ?? "Unable to save course.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save course.");
    }
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/courses" className="link">Dashboard / Courses</Link> / New
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Catalog</span>
          <h1>Add Course</h1>
        </div>
      </div>
      {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 16 }}>{error}</p>}
      <form onSubmit={handleSubmit} className="panel panel-slim" style={{ padding: 32 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {[{ label: "Course Code", key: "courseCode" }, { label: "Title", key: "title" }, { label: "Department", key: "department" }].map(f => (
            <div key={f.key}>
              <label>{f.label} <span style={{ color: 'var(--crimson)' }}>*</span></label>
              <input type="text" value={(form as any)[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} className="input" required />
            </div>
          ))}
          <div>
            <label>Credits</label>
            <input type="number" min={1} max={6} value={form.credits} onChange={e => setForm({ ...form, credits: Number(e.target.value) })} className="input" />
          </div>
          <div>
            <label>Max Capacity</label>
            <input type="number" min={1} value={form.maxCapacity} onChange={e => setForm({ ...form, maxCapacity: Number(e.target.value) })} className="input" />
          </div>
          <div>
            <label htmlFor="course-prerequisites">Prerequisite courses</label>
            <select
              id="course-prerequisites"
              multiple
              size={Math.min(5, Math.max(3, courses.length))}
              value={prerequisites}
              onChange={(event) => setPrerequisites(Array.from(event.target.selectedOptions, (option) => option.value))}
              className="input"
            >
              {courses.map((course) => <option key={course.courseCode} value={course.courseCode}>{course.courseCode} — {course.title}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="prerequisite-rule">Eligibility rule</label>
            <select id="prerequisite-rule" className="input" value={prerequisiteRule} onChange={(event) => setPrerequisiteRule(event.target.value as "all" | "any")}>
              <option value="all">Complete all selected courses</option>
              <option value="any">Complete any one selected course</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
          <button type="submit" className="btn btn-primary">Save Course</button>
          <Link href="/courses" className="btn btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
