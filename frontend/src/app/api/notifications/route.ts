import { NextRequest, NextResponse } from "next/server";
import {
  getCourses,
  getEnrollments,
  getFaculty,
  getStudents,
  getNotifications,
} from "@/lib/data";
import { getNotificationRequestUser } from "@/lib/notification-request-user";
import { isValidNotificationDate, publishStudentNotifications } from "@/lib/notifications";
import { EnrollmentStatus } from "@/lib/types";

type RequestBody = Record<string, unknown>;

async function readBody(req: NextRequest): Promise<RequestBody | null> {
  try {
    const body: unknown = await req.json();
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? body as RequestBody
      : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function GET(req: NextRequest) {
  const user = await getNotificationRequestUser(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "Student" || !user.linkedId) {
    return NextResponse.json({ error: "Notifications are available to linked student accounts." }, { status: 403 });
  }
  const notifications = (await getNotifications())
    .filter((notification) => notification.recipientId === user.linkedId)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  return NextResponse.json(notifications, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: NextRequest) {
  const user = await getNotificationRequestUser(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "Admin" && user.role !== "Faculty") {
    return NextResponse.json({ error: "Only administrators and faculty can send announcements." }, { status: 403 });
  }

  const body = await readBody(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });
  const category = body.category;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const courseCode = typeof body.courseCode === "string" ? body.courseCode.trim() : "";
  const eventDate = typeof body.eventDate === "string" ? body.eventDate : "";
  if (category !== "announcement" && category !== "exam") {
    return NextResponse.json({ error: "Choose an announcement or exam reminder." }, { status: 400 });
  }
  if (
    (body.title !== undefined && typeof body.title !== "string")
    || (body.message !== undefined && typeof body.message !== "string")
    || (body.courseCode !== undefined && typeof body.courseCode !== "string")
    || (body.eventDate !== undefined && typeof body.eventDate !== "string")
    || title.length < 1
    || title.length > 120
    || message.length < 1
    || message.length > 2000
    || courseCode.length > 40
  ) {
    return NextResponse.json({ error: "Provide a title (1-120 characters), message (1-2000 characters), and valid course." }, { status: 400 });
  }
  if (category === "exam" && (
    !isValidNotificationDate(eventDate)
    || eventDate < new Date().toISOString().slice(0, 10)
  )) {
    return NextResponse.json({ error: "Exam reminders need a valid future event date." }, { status: 400 });
  }
  if (category === "announcement" && eventDate) {
    return NextResponse.json({ error: "Only exam reminders can include an event date." }, { status: 400 });
  }
  if (user.role === "Faculty" && (!user.linkedId || !courseCode)) {
    return NextResponse.json({ error: "Faculty announcements must target one of your courses." }, { status: 403 });
  }

  const [courses, enrollments, students] = await Promise.all([
    getCourses(),
    getEnrollments(),
    user.role === "Admin" && !courseCode ? getStudents() : Promise.resolve([]),
  ]);
  if (courseCode && !courses.some((course) => course.courseCode === courseCode)) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role === "Faculty") {
    const faculty = (await getFaculty()).find((member) => member.id === user.linkedId);
    const assigned = courses.some((course) =>
      course.courseCode === courseCode
      && (course.instructorId === user.linkedId || faculty?.coursesTaught.includes(courseCode)),
    );
    if (!faculty || !assigned) {
      return NextResponse.json({ error: "You can only announce to courses assigned to your faculty account." }, { status: 403 });
    }
  }

  const recipientIds = courseCode
    ? enrollments
      .filter((enrollment) => enrollment.courseCode === courseCode && enrollment.status === EnrollmentStatus.Active)
      .map((enrollment) => enrollment.studentId)
    : students.map((student) => student.id);
  const notifications = await publishStudentNotifications(recipientIds, {
    category,
    title,
    message,
    createdByUserId: user.id,
    ...(courseCode ? { courseCode } : {}),
    ...(category === "exam" ? { eventDate } : {}),
  });
  if (notifications.length === 0) {
    return NextResponse.json({ error: "There are no eligible students for this announcement." }, { status: 409 });
  }
  return NextResponse.json({ sent: notifications.length }, { status: 201 });
}
