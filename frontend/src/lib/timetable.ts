import {
  EnrollmentStatus,
  TIMETABLE_DAYS,
  type Course,
  type Enrollment,
  type FacultyAvailability,
  type TimetableDay,
  type TimetableSlot,
} from "./types";

export type TimetableSlotInput = Omit<TimetableSlot, "slotId">;

export interface TimetableGenerationOptions {
  courses: Course[];
  availability: FacultyAvailability[];
  existingSlots: TimetableSlot[];
  enrollments: Enrollment[];
  rooms: string[];
  days: TimetableDay[];
  startTime: string;
  endTime: string;
  durationMinutes: number;
  stepMinutes: number;
}

const MAX_SEARCH_NODES = 30_000;

export function isTimetableDay(value: unknown): value is TimetableDay {
  return typeof value === "string" && TIMETABLE_DAYS.some((day) => day === value);
}

export function timeToMinutes(value: string): number | null {
  const match = /^(?:[01]\d|2[0-3]):[0-5]\d$/.exec(value);
  if (!match) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function isValidTimeRange(startTime: string, endTime: string): boolean {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return start !== null && end !== null && start < end;
}

function intervalsOverlap(first: TimetableSlotInput, second: TimetableSlotInput): boolean {
  if (first.day !== second.day) return false;
  const firstStart = timeToMinutes(first.startTime);
  const firstEnd = timeToMinutes(first.endTime);
  const secondStart = timeToMinutes(second.startTime);
  const secondEnd = timeToMinutes(second.endTime);
  if (firstStart === null || firstEnd === null || secondStart === null || secondEnd === null) return false;
  return firstStart < secondEnd && firstEnd > secondStart;
}

function activeStudentsByCourse(enrollments: Enrollment[]): Map<string, Set<string>> {
  const students = new Map<string, Set<string>>();
  for (const enrollment of enrollments) {
    if (enrollment.status !== EnrollmentStatus.Active) continue;
    const courseStudents = students.get(enrollment.courseCode) ?? new Set<string>();
    courseStudents.add(enrollment.studentId);
    students.set(enrollment.courseCode, courseStudents);
  }
  return students;
}

export function getTimetableConflicts(
  candidate: TimetableSlotInput,
  scheduled: TimetableSlotInput[],
  enrollments: Enrollment[],
): string[] {
  const studentsByCourse = activeStudentsByCourse(enrollments);
  const candidateStudents = studentsByCourse.get(candidate.courseCode) ?? new Set<string>();
  const conflicts = new Set<string>();

  for (const existing of scheduled) {
    if (!intervalsOverlap(candidate, existing)) continue;
    if (candidate.courseCode === existing.courseCode) conflicts.add("course");
    if (candidate.facultyId === existing.facultyId) conflicts.add("faculty");
    if (candidate.room.trim().toLowerCase() === existing.room.trim().toLowerCase()) {
      conflicts.add("classroom");
    }
    const existingStudents = studentsByCourse.get(existing.courseCode) ?? new Set<string>();
    if ([...candidateStudents].some((studentId) => existingStudents.has(studentId))) {
      conflicts.add("students");
    }
  }
  return [...conflicts];
}

export function isFacultyAvailable(
  candidate: TimetableSlotInput,
  availability: FacultyAvailability[],
): boolean {
  const start = timeToMinutes(candidate.startTime);
  const end = timeToMinutes(candidate.endTime);
  if (start === null || end === null || start >= end) return false;
  return availability.some((entry) => {
    if (entry.facultyId !== candidate.facultyId || entry.day !== candidate.day) return false;
    const availableFrom = timeToMinutes(entry.startTime);
    const availableUntil = timeToMinutes(entry.endTime);
    return availableFrom !== null && availableUntil !== null && availableFrom <= start && availableUntil >= end;
  });
}

export function hasFacultyAvailabilityConflict(
  candidate: Pick<FacultyAvailability, "facultyId" | "day" | "startTime" | "endTime">,
  existing: FacultyAvailability[],
  excludeId?: string,
): boolean {
  const start = timeToMinutes(candidate.startTime);
  const end = timeToMinutes(candidate.endTime);
  if (start === null || end === null || start >= end) return false;
  return existing.some((entry) => {
    if (entry.availabilityId === excludeId || entry.facultyId !== candidate.facultyId || entry.day !== candidate.day) {
      return false;
    }
    const entryStart = timeToMinutes(entry.startTime);
    const entryEnd = timeToMinutes(entry.endTime);
    return entryStart !== null && entryEnd !== null && start < entryEnd && end > entryStart;
  });
}

export function getSlotValidationErrors(
  candidate: TimetableSlotInput,
  availability: FacultyAvailability[],
  scheduled: TimetableSlotInput[],
  enrollments: Enrollment[],
): string[] {
  const errors: string[] = [];
  if (!isTimetableDay(candidate.day)) errors.push("Choose a valid weekday.");
  if (!isValidTimeRange(candidate.startTime, candidate.endTime)) errors.push("Choose a valid start and end time.");
  if (!candidate.room.trim() || candidate.room.trim().length > 40) errors.push("Room must be 1 to 40 characters.");
  if (!candidate.courseCode.trim()) errors.push("A course is required.");
  if (!candidate.facultyId.trim()) errors.push("The course must have an assigned instructor.");
  if (errors.length > 0) return errors;
  if (!isFacultyAvailable(candidate, availability)) errors.push("The instructor is not available for the full time slot.");
  const conflicts = getTimetableConflicts(candidate, scheduled, enrollments);
  if (conflicts.includes("faculty")) errors.push("The instructor has another class at that time.");
  if (conflicts.includes("classroom")) errors.push("The classroom is already booked at that time.");
  if (conflicts.includes("students")) errors.push("Enrolled students have another class at that time.");
  if (conflicts.includes("course")) errors.push("This course is already scheduled at that time.");
  return errors;
}

export function generateWeeklyTimetable(options: TimetableGenerationOptions): TimetableSlotInput[] | null {
  const start = timeToMinutes(options.startTime);
  const end = timeToMinutes(options.endTime);
  if (
    start === null
    || end === null
    || start >= end
    || options.courses.length === 0
    || options.rooms.length === 0
    || options.days.length === 0
    || !options.days.every(isTimetableDay)
    || !Number.isInteger(options.durationMinutes)
    || options.durationMinutes < 30
    || options.durationMinutes > 180
    || !Number.isInteger(options.stepMinutes)
    || options.stepMinutes < 15
    || options.stepMinutes > 120
    || options.rooms.some((room) => !room.trim() || room.length > 40)
  ) {
    return null;
  }

  const candidateSets = options.courses.map((course) => {
    if (!course.instructorId) return { courseCode: course.courseCode, candidates: [] as TimetableSlotInput[] };
    const candidates: TimetableSlotInput[] = [];
    const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    for (const day of options.days) {
      for (let slotStart = start; slotStart + options.durationMinutes <= end; slotStart += options.stepMinutes) {
        for (const room of options.rooms) {
          const candidate: TimetableSlotInput = {
            courseCode: course.courseCode,
            facultyId: course.instructorId,
            day,
            startTime: toTime(slotStart),
            endTime: toTime(slotStart + options.durationMinutes),
            room,
          };
          if (!isFacultyAvailable(candidate, options.availability)) continue;
          if (getTimetableConflicts(candidate, options.existingSlots, options.enrollments).length > 0) continue;
          candidates.push(candidate);
        }
      }
    }
    return { courseCode: course.courseCode, candidates };
  }).sort((a, b) => a.candidates.length - b.candidates.length);

  if (candidateSets.some((set) => set.candidates.length === 0)) return null;
  const scheduled: TimetableSlotInput[] = [];
  let searchNodes = 0;

  function assign(courseIndex: number): boolean {
    if (courseIndex === candidateSets.length) return true;
    for (const candidate of candidateSets[courseIndex].candidates) {
      if (searchNodes >= MAX_SEARCH_NODES) return false;
      searchNodes += 1;
      if (getTimetableConflicts(candidate, [...options.existingSlots, ...scheduled], options.enrollments).length > 0) {
        continue;
      }
      scheduled.push(candidate);
      if (assign(courseIndex + 1)) return true;
      scheduled.pop();
    }
    return false;
  }

  return assign(0) ? scheduled : null;
}
