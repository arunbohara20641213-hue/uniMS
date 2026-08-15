import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getFaculty, saveFaculty } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getFaculty());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const list = await getFaculty();
  if (list.find(f => f.id === body.id))
    return NextResponse.json({ error: "Duplicate ID" }, { status: 409 });
  const f = { ...body, coursesTaught: body.coursesTaught || [] };
  list.push(f);
  await saveFaculty(list);
  return NextResponse.json(f, { status: 201 });
}
