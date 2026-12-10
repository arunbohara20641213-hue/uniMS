import { NextRequest, NextResponse } from "next/server";
import { getTimetable, saveTimetable } from "@/lib/data";
import { getApiUser, hasApiRole } from "@/lib/api-user";

type RouteContext = { params: Promise<{ slotId: string }> };

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const user = await getApiUser(req);
  if (!hasApiRole(user, ["Admin"])) {
    return NextResponse.json({ error: "Only administrators can remove timetable slots." }, { status: user ? 403 : 401 });
  }
  const { slotId } = await params;
  const timetable = await getTimetable();
  if (!timetable.slots.some((slot) => slot.slotId === slotId)) {
    return NextResponse.json({ error: "Timetable slot not found." }, { status: 404 });
  }
  timetable.slots = timetable.slots.filter((slot) => slot.slotId !== slotId);
  await saveTimetable(timetable);
  return NextResponse.json({ deleted: true });
}
