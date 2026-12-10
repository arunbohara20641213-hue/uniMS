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

export async function GET(_req: Request, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const { enrollmentId } = await params;
  const list = await getAttendanceRecords();
  const att = list.find(a => a.enrollmentId === enrollmentId);
  if (!att) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const total = att.records.length;
  const present = att.records.filter(r => r.status === 0).length;
  const absent = att.records.filter(r => r.status === 1).length;
  const late = att.records.filter(r => r.status === 2).length;
  const excused = att.records.filter(r => r.status === 3).length;
  const effective = present + late + excused;
  const pct = total > 0 ? (effective / total) * 100 : 0;

  return NextResponse.json({ ...att, total, present, absent, late, excused, percentage: pct });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const user = await getUser(req);
  if (!user || !requireRole(user, ["Admin", "Faculty"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { enrollmentId } = await params;
  const body = await req.json();
  const list = await getAttendanceRecords();
  const att = list.find(a => a.enrollmentId === enrollmentId);
  if (!att) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let newAbsenceRecorded: string | null = null;
  if (body.action === "updateStatus") {
    const rec = att.records.find(r => r.date === body.date);
    if (!rec) return NextResponse.json({ error: "Record not found" }, { status: 404 });
    const previousStatus = rec.status;
    rec.status = body.status;
    if (previousStatus !== AttendanceStatus.Absent && body.status === AttendanceStatus.Absent) {
      newAbsenceRecorded = rec.date;
    }
  }

  await saveAttendanceRecords(list);
  if (newAbsenceRecorded) {
    const enrollment = (await getEnrollments()).find((record) => record.enrollmentId === enrollmentId);
    if (enrollment) {
      await publishStudentNotifications([enrollment.studentId], {
        category: "attendance",
        title: "Absence recorded",
        message: `An absence was recorded on ${newAbsenceRecorded}. Review the attendance record if you think this is incorrect.`,
        createdByUserId: user.id,
        courseCode: enrollment.courseCode,
        referenceId: enrollmentId,
      });
    }
  }
  return NextResponse.json(att);
}
