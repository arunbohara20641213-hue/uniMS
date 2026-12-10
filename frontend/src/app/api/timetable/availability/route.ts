import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getFaculty, getTimetable, saveTimetable } from "@/lib/data";
import { getApiUser, hasApiRole, readJsonObject } from "@/lib/api-user";
import { hasFacultyAvailabilityConflict, isTimetableDay, isValidTimeRange } from "@/lib/timetable";

export async function GET(req: NextRequest) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  if (user.role === "Faculty" && !user.linkedId) {
    return NextResponse.json({ error: "Your account is not linked to a faculty record." }, { status: 403 });
  }
  const timetable = await getTimetable();
  const availability = user.role === "Admin"
    ? timetable.availability
    : timetable.availability.filter((entry) => entry.facultyId === user.linkedId);
  return NextResponse.json(availability);
}

export async function POST(req: NextRequest) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin", "Faculty"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }
  const linkedFacultyId = user.role === "Faculty" ? user.linkedId : undefined;
  if (user.role === "Faculty" && !linkedFacultyId) {
    return NextResponse.json({ error: "Your account is not linked to a faculty record." }, { status: 403 });
  }

  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "A valid JSON object is required." }, { status: 400 });
  const facultyId = user.role === "Faculty"
    ? linkedFacultyId
    : typeof body.facultyId === "string" ? body.facultyId.trim() : "";
  const day = body.day;
  const startTime = body.startTime;
  const endTime = body.endTime;
  if (!facultyId || !isTimetableDay(day) || typeof startTime !== "string" || typeof endTime !== "string"
      || !isValidTimeRange(startTime, endTime)) {
    return NextResponse.json({ error: "Provide a faculty member, weekday, and valid time range." }, { status: 400 });
  }
  if (!facultyId) return NextResponse.json({ error: "A faculty member is required." }, { status: 400 });
  const faculty = (await getFaculty()).find((member) => member.id === facultyId);
  if (!faculty) return NextResponse.json({ error: "Faculty record not found." }, { status: 404 });

  const timetable = await getTimetable();
  if (hasFacultyAvailabilityConflict({ facultyId, day, startTime, endTime }, timetable.availability)) {
    return NextResponse.json({ error: "This availability overlaps an existing availability window." }, { status: 409 });
  }
  const availability = { availabilityId: randomUUID(), facultyId, day, startTime, endTime };
  timetable.availability.push(availability);
  await saveTimetable(timetable);
  return NextResponse.json(availability, { status: 201 });
}
