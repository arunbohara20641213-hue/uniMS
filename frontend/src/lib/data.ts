import { promises as fs } from "fs";
import { randomUUID } from "node:crypto";
import path from "path";
import type {
  Student, Faculty, Course, Enrollment, Department,
  GradeBook, Attendance, Fees, User,
  FacultyAvailability, TimetableSlot, TimetableStore,
  Exam,
  StudentNotification,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

async function readJson<T>(file: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), "utf-8");
    return JSON.parse(raw) as T[];
  } catch { return []; }
}

async function writeJson<T>(file: string, data: T[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const target = path.join(DATA_DIR, file);
  const temporary = `${target}.${process.pid}.tmp`;
  await fs.writeFile(temporary, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(temporary, target);
}

// Students
export async function getStudents() { return readJson<Student>("students.json"); }
export async function saveStudents(s: Student[]) { return writeJson("students.json", s); }

// Faculty
export async function getFaculty() { return readJson<Faculty>("faculty.json"); }
export async function saveFaculty(f: Faculty[]) { return writeJson("faculty.json", f); }

// Courses
export async function getCourses() { return readJson<Course>("courses.json"); }
export async function saveCourses(c: Course[]) { return writeJson("courses.json", c); }

// Enrollments
export async function getEnrollments() { return readJson<Enrollment>("enrollments.json"); }
export async function saveEnrollments(e: Enrollment[]) { return writeJson("enrollments.json", e); }

// Departments
export async function getDepartments() { return readJson<Department>("departments.json"); }
export async function saveDepartments(d: Department[]) { return writeJson("departments.json", d); }

// GradeBooks
export async function getGradeBooks() { return readJson<GradeBook>("gradebooks.json"); }
export async function saveGradeBooks(g: GradeBook[]) { return writeJson("gradebooks.json", g); }

// Attendance
export async function getAttendanceRecords() { return readJson<Attendance>("attendance.json"); }
export async function saveAttendanceRecords(a: Attendance[]) { return writeJson("attendance.json", a); }

// Fees
export async function getFees() { return readJson<Fees>("fees.json"); }
export async function saveFees(f: Fees[]) { return writeJson("fees.json", f); }

// Users
export async function getUsers() { return readJson<User>("users.json"); }
export async function saveUsers(u: User[]) { return writeJson("users.json", u); }

export async function getTimetable(): Promise<TimetableStore> {
  const file = path.join(process.cwd(), "data", "timetable.json");
  let raw: string;
  try {
    raw = await fs.readFile(file, "utf-8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return { availability: [], slots: [] };
    }
    throw error;
  }

  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Timetable data must be a JSON object.");
  }
  const timetable = parsed as { availability?: unknown; slots?: unknown };
  if (!Array.isArray(timetable.availability) || !Array.isArray(timetable.slots)) {
    throw new Error("Timetable data must include availability and slots arrays.");
  }
  return {
    availability: timetable.availability as FacultyAvailability[],
    slots: timetable.slots as TimetableSlot[],
  };
}

export async function saveTimetable(timetable: TimetableStore): Promise<void> {
  const directory = path.join(process.cwd(), "data");
  await fs.mkdir(directory, { recursive: true });
  const target = path.join(directory, "timetable.json");
  const temporary = `${target}.${process.pid}.${randomUUID()}.tmp`;
  await fs.writeFile(temporary, JSON.stringify(timetable, null, 2), "utf-8");
  await fs.rename(temporary, target);
}

// Examinations
export async function getExams() { return readJson<Exam>("exams.json"); }
export async function saveExams(exams: Exam[]) { return writeJson("exams.json", exams); }

// Student notifications
export async function getNotifications() { return readJson<StudentNotification>("notifications.json"); }
export async function saveNotifications(notifications: StudentNotification[]) { return writeJson("notifications.json", notifications); }

// Generate IDs
export function generateEnrollmentId(): string {
  return "ENR" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
}
