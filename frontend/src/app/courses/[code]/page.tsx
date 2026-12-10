"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { Course } from "@/lib/types";

export default function CourseDetail() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [c, setC] = useState<Course | null>(null);
  const [role, setRole] = useState("");
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [selectedPrerequisites, setSelectedPrerequisites] = useState<string[]>([]);
  const [prerequisiteRule, setPrerequisiteRule] = useState<"all" | "any">("all");
  const [savingPrerequisites, setSavingPrerequisites] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    fetch(`/api/courses/${encodeURIComponent(code)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Course not found.");
        const course = await response.json() as Course;
        setC(course);
        setSelectedPrerequisites(course.prerequisites ?? []);
        setPrerequisiteRule(course.prerequisiteRule ?? "all");
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load course."));
    fetch("/api/courses")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load course catalog.");
        setAllCourses(await response.json() as Course[]);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load course catalog."));
  }, [code]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function savePrerequisites() {
    setSavingPrerequisites(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(code)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prerequisites: selectedPrerequisites, prerequisiteRule }),
      });
      const data = await response.json() as Course | { error?: string };
      if (!response.ok) throw new Error("error" in data ? data.error ?? "Unable to update prerequisites." : "Unable to update prerequisites.");
      if (!("courseCode" in data)) throw new Error("The course update response was invalid.");
      setC(data);
      setSelectedPrerequisites(data.prerequisites ?? []);
      setPrerequisiteRule(data.prerequisiteRule ?? "all");
      setNotice("Prerequisites saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update prerequisites.");
    } finally {
      setSavingPrerequisites(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this course? This will cascade to enrollments.")) return;
    if ((await fetch(`/api/courses/${code}`, { method: "DELETE" })).ok) router.push("/courses");
  }

  if (!c) return <div className="page">{error ? <p role="alert" style={{ color: "var(--crimson)" }}>{error}</p> : <p style={{ opacity: 0.4 }}>Loading...</p>}</div>;
  const pct = Math.round((c.enrolledStudents.length / c.maxCapacity) * 100);
  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="breadcrumb">
        <Link href="/courses" className="link">Dashboard / Courses</Link> / {code}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Academic Catalog</span>
          <h1>{c.title}</h1>
        </div>
        <div className="meta">{c.courseCode}</div>
      </div>
      <div className="panel panel-slim">
        <div className="detail-grid">
          {[
            { label: "Code", val: c.courseCode }, { label: "Title", val: c.title },
            { label: "Credits", val: c.credits }, { label: "Department", val: c.department },
            { label: "Instructor", val: c.instructorId || "Not assigned" },
          ].map(f => (
            <div key={f.label} className="field">
              <div className="label">{f.label}</div>
              <div className="value">{f.val}</div>
            </div>
          ))}
          <div className="field">
            <div className="label">Capacity</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--line)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 3,
                  background: pct >= 90 ? 'var(--crimson)' : pct >= 75 ? 'var(--gold)' : 'var(--evergreen)',
                  width: `${pct}%`
                }} />
              </div>
              <span style={{ fontWeight: 500, fontSize: 13 }}>{c.enrolledStudents.length}/{c.maxCapacity}</span>
            </div>
          </div>
          <div className="field">
            <div className="label">Prerequisite rule</div>
            <div className="value">{(c.prerequisiteRule ?? "all") === "any" ? "Complete any one" : "Complete all"}</div>
          </div>
        </div>
        <div style={{ borderTop: '1px dashed var(--line)', marginTop: 20, paddingTop: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>Prerequisite courses</div>
          {c.prerequisites?.length
            ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {c.prerequisites.map((prerequisite) => {
                  const prerequisiteCourse = allCourses.find((course) => course.courseCode === prerequisite);
                  return prerequisiteCourse
                    ? <Link key={prerequisite} href={`/courses/${encodeURIComponent(prerequisite)}`} className="pill navy">{prerequisite} · {prerequisiteCourse.title}</Link>
                    : <span key={prerequisite} className="pill gold">{prerequisite} (record unavailable)</span>;
                })}
              </div>
            : <span style={{ fontSize: 13, opacity: 0.6 }}>No prerequisites</span>}
        </div>
        <div style={{ borderTop: '1px dashed var(--line)', marginTop: 20, paddingTop: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>Enrolled Students</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {c.enrolledStudents.length > 0
              ? c.enrolledStudents.map(s => <Link key={s} href={`/students/${s}`} className="pill navy">{s}</Link>)
              : <span style={{ fontSize: 13, opacity: 0.4 }}>No students enrolled</span>}
          </div>
        </div>
      </div>
      {role === "Admin" && (
        <section className="panel panel-slim" style={{ marginTop: 20 }}>
          <h2>Manage prerequisites</h2>
          <p style={{ margin: "8px 0 16px", opacity: 0.7 }}>Select one or more completed courses students must have taken.</p>
          {error && <p role="alert" style={{ color: "var(--crimson)", marginBottom: 12 }}>{error}</p>}
          {notice && <p role="status" style={{ color: "var(--evergreen)", marginBottom: 12 }}>{notice}</p>}
          <div className="detail-grid">
            <div>
              <label htmlFor="course-prerequisites">Prerequisite courses</label>
              <select
                id="course-prerequisites"
                className="input"
                multiple
                size={Math.min(6, Math.max(3, allCourses.length - 1))}
                value={selectedPrerequisites}
                onChange={(event) => setSelectedPrerequisites(Array.from(event.target.selectedOptions, (option) => option.value))}
              >
                {allCourses.filter((course) => course.courseCode !== c.courseCode).map((course) => (
                  <option key={course.courseCode} value={course.courseCode}>{course.courseCode} — {course.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prerequisite-rule">Eligibility rule</label>
              <select
                id="prerequisite-rule"
                className="input"
                value={prerequisiteRule}
                onChange={(event) => setPrerequisiteRule(event.target.value as "all" | "any")}
              >
                <option value="all">Complete all selected courses</option>
                <option value="any">Complete any one selected course</option>
              </select>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={savePrerequisites} disabled={savingPrerequisites} style={{ marginTop: 16 }}>
            {savingPrerequisites ? "Saving..." : "Save prerequisites"}
          </button>
        </section>
      )}
      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <Link href="/courses" className="btn btn-ghost">← Back</Link>
        {role === "Admin" && <button onClick={handleDelete} className="btn btn-danger">Delete Course</button>}
      </div>
    </div>
  );
}
