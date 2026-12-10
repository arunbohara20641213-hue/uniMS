import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getAttendanceRecords, getEnrollments, saveAttendanceRecords } from "@/lib/data";
import { publishStudentNotifications } from "@/lib/notifications";
import { AttendanceStatus } from "@/lib/types";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getAttendanceRecords());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user || !requireRole(user, ["Admin", "Faculty"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { enrollmentId, date, status, notes } = await req.json();
  const list = await getAttendanceRecords();
  let att = list.find(a => a.enrollmentId === enrollmentId);
  if (!att) {
    att = { enrollmentId, records: [] };
    list.push(att);
  }
  if (att.records.find(r => r.date === date))
    return NextResponse.json({ error: "Duplicate date" }, { status: 400 });
  att.records.push({ date, status, notes: notes || "" });
  await saveAttendanceRecords(list);
  if (status === AttendanceStatus.Absent) {
    const enrollment = (await getEnrollments()).find((record) => record.enrollmentId === enrollmentId);
    if (enrollment) {
      await publishStudentNotifications([enrollment.studentId], {
        category: "attendance",
        title: "Absence recorded",
        message: `An absence was recorded on ${date}. Review the attendance record if you think this is incorrect.`,
        createdByUserId: user.id,
        courseCode: enrollment.courseCode,
        referenceId: enrollmentId,
      });
    }
  }
  return NextResponse.json(att, { status: 201 });
}
