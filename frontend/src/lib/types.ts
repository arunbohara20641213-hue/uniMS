export interface Person {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  dateOfBirth: string;
}

export interface Student extends Person {
  rollNumber: string;
  department: string;
  semester: number;
  cgpa: number;
  enrolledCourses: string[];
}

export interface Faculty extends Person {
  employeeId: string;
  department: string;
  designation: string;
  salary: number;
  coursesTaught: string[];
}

export interface Course {
  courseCode: string;
  title: string;
  credits: number;
  department: string;
  instructorId: string;
  maxCapacity: number;
  enrolledStudents: string[];
  prerequisites?: string[];
  prerequisiteRule?: "all" | "any";
}

export const TIMETABLE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type TimetableDay = typeof TIMETABLE_DAYS[number];

export interface FacultyAvailability {
  availabilityId: string;
  facultyId: string;
  day: TimetableDay;
  startTime: string;
  endTime: string;
}

export interface TimetableSlot {
  slotId: string;
  courseCode: string;
  facultyId: string;
  day: TimetableDay;
  startTime: string;
  endTime: string;
  room: string;
}

export interface TimetableStore {
  availability: FacultyAvailability[];
  slots: TimetableSlot[];
}

export interface Exam {
  examId: string;
  courseCode: string;
  examDate: string;
  startTime: string;
  endTime: string;
  room: string;
  invigilatorIds: string[];
  announcement: string;
  createdByUserId: string;
  createdAt: string;
}

export enum EnrollmentStatus { Active, Dropped, Completed }

export interface Enrollment {
  enrollmentId: string;
  studentId: string;
  courseCode: string;
  enrollmentDate: string;
  grade: string;
  status: EnrollmentStatus;
}

export interface Department {
  name: string;
  hodId: string;
  courses: string[];
  facultyIds: string[];
  studentIds: string[];
}

export interface GradeComponent {
  name: string;
  maxScore: number;
  weight: number;
  scoreEarned: number;
  isEntered: boolean;
}

export interface FinalGrade {
  letterGrade: string;
  gpaPoints: number;
  percentage: number;
}

export interface GradeBook {
  enrollmentId: string;
  components: GradeComponent[];
  finalized: boolean;
  finalGrade: FinalGrade | null;
}

export enum AttendanceStatus { Present, Absent, Late, Excused }

export interface AttendanceRecord {
  date: string;
  status: AttendanceStatus;
  notes: string;
}

export interface Attendance {
  enrollmentId: string;
  records: AttendanceRecord[];
}

export interface FeePayment {
  date: string;
  amount: number;
  method: string;
  receiptNo: string;
  notes: string;
}

export interface FeeStructure {
  tuitionFee: number;
  labFee: number;
  libraryFee: number;
  sportsFee: number;
  otherFees: number;
}

export interface Fees {
  studentId: string;
  structure: FeeStructure;
  payments: FeePayment[];
  dueDate: string;
}

export type NotificationCategory = "announcement" | "attendance" | "exam" | "fee";

export interface StudentNotification {
  notificationId: string;
  recipientId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  courseCode: string | null;
  eventDate: string | null;
  referenceId: string | null;
  createdByUserId: string;
  createdAt: string;
  readAt: string | null;
}

export type UserRole = "Admin" | "Faculty" | "Student";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  linkedId?: string;
}

// Dashboard
export interface DashboardStats {
  totalStudents: number;
  totalFaculty: number;
  totalCourses: number;
  totalEnrollments: number;
  totalDepartments: number;
  lowAttendance: number;
  outstandingFees: number;
  pendingGrades: number;
}
