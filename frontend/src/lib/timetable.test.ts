import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getTimetable, saveTimetable } from "./data";
import {
  generateWeeklyTimetable,
  getSlotValidationErrors,
  getTimetableConflicts,
  hasFacultyAvailabilityConflict,
  isFacultyAvailable,
} from "./timetable";
import {
  EnrollmentStatus,
  type Course,
  type Enrollment,
  type FacultyAvailability,
  type TimetableSlot,
} from "./types";

const courses: Course[] = [
  {
    courseCode: "CS101",
    title: "Foundations",
    credits: 3,
    department: "Computing",
    instructorId: "faculty-1",
    maxCapacity: 30,
    enrolledStudents: [],
  },
  {
    courseCode: "CS102",
    title: "Systems",
    credits: 3,
    department: "Computing",
    instructorId: "faculty-1",
    maxCapacity: 30,
    enrolledStudents: [],
  },
];

const availability: FacultyAvailability[] = [{
  availabilityId: "availability-1",
  facultyId: "faculty-1",
  day: "Monday",
  startTime: "09:00",
  endTime: "12:00",
}];

const enrollments: Enrollment[] = [
  {
    enrollmentId: "enrollment-1",
    studentId: "student-1",
    courseCode: "CS101",
    enrollmentDate: "2026-01-01",
    grade: "",
    status: EnrollmentStatus.Active,
  },
  {
    enrollmentId: "enrollment-2",
    studentId: "student-1",
    courseCode: "CS102",
    enrollmentDate: "2026-01-01",
    grade: "",
    status: EnrollmentStatus.Active,
  },
];

describe("timetable validation", () => {
  it("persists timetable availability and slots in the JSON store", async () => {
    const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "unims-timetable-"));
    const originalDirectory = process.cwd();
    const timetable = {
      availability,
      slots: [{
        slotId: "slot-persisted",
        courseCode: "CS101",
        facultyId: "faculty-1",
        day: "Monday" as const,
        startTime: "09:00",
        endTime: "10:00",
        room: "A-101",
      }],
    };

    try {
      process.chdir(temporaryDirectory);
      expect(await getTimetable()).toEqual({ availability: [], slots: [] });
      await saveTimetable(timetable);
      expect(await getTimetable()).toEqual(timetable);
    } finally {
      process.chdir(originalDirectory);
      await fs.rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it("detects faculty, room, student, and same-course conflicts while allowing adjacent slots", () => {
    const first: TimetableSlot = {
      slotId: "slot-1",
      courseCode: "CS101",
      facultyId: "faculty-1",
      day: "Monday",
      startTime: "09:00",
      endTime: "10:00",
      room: "A-101",
    };
    const overlapping: TimetableSlot = {
      ...first,
      slotId: "slot-2",
      courseCode: "CS102",
      startTime: "09:30",
      endTime: "10:30",
      room: "a-101",
    };
    expect(getTimetableConflicts(overlapping, [first], enrollments).sort()).toEqual([
      "classroom",
      "faculty",
      "students",
    ]);
    expect(getTimetableConflicts({ ...overlapping, courseCode: "CS101" }, [first], enrollments)).toContain("course");
    expect(getTimetableConflicts({ ...overlapping, startTime: "10:00", endTime: "11:00" }, [first], enrollments)).toEqual([]);
    expect(getTimetableConflicts(overlapping, [first], enrollments.map((entry) => (
      entry.courseCode === "CS102" ? { ...entry, status: EnrollmentStatus.Dropped } : entry
    )))).not.toContain("students");
  });

  it("requires a full faculty availability window and rejects overlapping availability records", () => {
    const candidate = {
      courseCode: "CS101",
      facultyId: "faculty-1",
      day: "Monday" as const,
      startTime: "09:30",
      endTime: "10:30",
      room: "A-101",
    };
    expect(isFacultyAvailable(candidate, availability)).toBe(true);
    expect(isFacultyAvailable({ ...candidate, endTime: "12:30" }, availability)).toBe(false);
    expect(hasFacultyAvailabilityConflict({
      facultyId: "faculty-1",
      day: "Monday",
      startTime: "10:00",
      endTime: "11:00",
    }, availability)).toBe(true);
    expect(hasFacultyAvailabilityConflict({
      facultyId: "faculty-1",
      day: "Monday",
      startTime: "12:00",
      endTime: "13:00",
    }, availability)).toBe(false);
  });

  it("generates a conflict-free weekly schedule or returns no result when resources are insufficient", () => {
    const generated = generateWeeklyTimetable({
      courses,
      availability,
      existingSlots: [],
      enrollments,
      rooms: ["A-101"],
      days: ["Monday"],
      startTime: "09:00",
      endTime: "12:00",
      durationMinutes: 60,
      stepMinutes: 60,
    });
    expect(generated).toHaveLength(2);
    if (!generated || generated.length !== 2) throw new Error("Expected two generated course slots.");
    expect(generated[0].endTime).toBe(generated[1].startTime);
    expect(getTimetableConflicts(generated[0], [generated[1]], enrollments)).toEqual([]);

    expect(generateWeeklyTimetable({
      courses,
      availability,
      existingSlots: [],
      enrollments,
      rooms: ["A-101"],
      days: ["Monday"],
      startTime: "09:00",
      endTime: "10:00",
      durationMinutes: 60,
      stepMinutes: 60,
    })).toBeNull();
  });

  it("reports all constraints preventing an individual slot", () => {
    const candidate = {
      courseCode: "CS102",
      facultyId: "faculty-1",
      day: "Monday" as const,
      startTime: "09:30",
      endTime: "10:30",
      room: "A-101",
    };
    const scheduled: TimetableSlot[] = [{
      slotId: "slot-1",
      courseCode: "CS101",
      facultyId: "faculty-1",
      day: "Monday",
      startTime: "09:00",
      endTime: "10:00",
      room: "A-101",
    }];
    expect(getSlotValidationErrors(candidate, availability, scheduled, enrollments)).toEqual([
      "The instructor has another class at that time.",
      "The classroom is already booked at that time.",
      "Enrolled students have another class at that time.",
    ]);
  });
});
