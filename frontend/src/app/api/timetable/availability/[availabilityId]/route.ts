import { NextRequest, NextResponse } from "next/server";
import { getFaculty, getTimetable, saveTimetable } from "@/lib/data";
import { getApiUser, hasApiRole, readJsonObject } from "@/lib/api-user";
import {
  hasFacultyAvailabilityConflict,
  isFacultyAvailable,
  isTimetableDay,
  isValidTimeRange,
} from "@/lib/timetable";

type RouteContext = { params: Promise<{ availabilityId: string }> };

export async function PUT(req: NextRequest, { params }: RouteContext) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  const linkedFacultyId = user.role === "Faculty" ? user.linkedId : undefined;
  if (user.role === "Faculty" && !linkedFacultyId) {
    return NextResponse.json({ error: "Your account is not linked to a faculty record." }, { status: 403 });
  }

  const { availabilityId } = await params;
  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });
  const timetable = await getTimetable();
  const existing = timetable.availability.find((entry) => entry.availabilityId === availabilityId);
  if (!existing) return NextResponse.json({ error: "Availability entry not found." }, { status: 404 });
  if (user.role === "Faculty" && existing.facultyId !== linkedFacultyId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const facultyId = user.role === "Faculty"
    ? linkedFacultyId
    : typeof body.facultyId === "string" ? body.facultyId.trim() : existing.facultyId;
  const day = body.day;
  const startTime = body.startTime;
  const endTime = body.endTime;
  if (!facultyId || !isTimetableDay(day) || typeof startTime !== "string" || typeof endTime !== "string"
      || !isValidTimeRange(startTime, endTime)) {
    return NextResponse.json({ error: "Provide a faculty member, weekday, and valid time range." }, { status: 400 });
  }
  if (!(await getFaculty()).some((member) => member.id === facultyId)) {
    return NextResponse.json({ error: "Faculty record not found." }, { status: 404 });
  }
  const updatedAvailability = {
    availabilityId,
    facultyId,
    day,
    startTime,
    endTime,
  };
  if (hasFacultyAvailabilityConflict(updatedAvailability, timetable.availability, availabilityId)) {
    return NextResponse.json({ error: "This availability overlaps an existing availability window." }, { status: 409 });
  }

  const nextAvailability = timetable.availability
    .filter((entry) => entry.availabilityId !== availabilityId)
    .concat(updatedAvailability);
  const affectedFacultyIds = new Set([existing.facultyId, facultyId]);
  const invalidatesSchedule = timetable.slots.some((slot) =>
    affectedFacultyIds.has(slot.facultyId) && !isFacultyAvailable(slot, nextAvailability),
  );
  if (invalidatesSchedule) {
    return NextResponse.json({ error: "Changing this availability would invalidate an existing timetable slot." }, { status: 409 });
  }
  timetable.availability = nextAvailability;
  await saveTimetable(timetable);
  return NextResponse.json(updatedAvailability);
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  const linkedFacultyId = user.role === "Faculty" ? user.linkedId : undefined;
  if (user.role === "Faculty" && !linkedFacultyId) {
    return NextResponse.json({ error: "Your account is not linked to a faculty record." }, { status: 403 });
  }

  const { availabilityId } = await params;
  const timetable = await getTimetable();
  const existing = timetable.availability.find((entry) => entry.availabilityId === availabilityId);
  if (!existing) return NextResponse.json({ error: "Availability entry not found." }, { status: 404 });
  if (user.role === "Faculty" && existing.facultyId !== linkedFacultyId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const nextAvailability = timetable.availability.filter((entry) => entry.availabilityId !== availabilityId);
  if (timetable.slots.some((slot) =>
    slot.facultyId === existing.facultyId && !isFacultyAvailable(slot, nextAvailability),
  )) {
    return NextResponse.json({ error: "Deleting this availability would invalidate an existing timetable slot." }, { status: 409 });
  }
  timetable.availability = nextAvailability;
  await saveTimetable(timetable);
  return NextResponse.json({ deleted: true });
}
