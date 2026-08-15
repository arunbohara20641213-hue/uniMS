import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getDepartments, saveDepartments } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getDepartments());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const list = await getDepartments();
  if (list.find(d => d.name === body.name))
    return NextResponse.json({ error: "Duplicate name" }, { status: 409 });
  const d = { name: body.name, hodId: body.hodId || "", courses: [], facultyIds: [], studentIds: [] };
  list.push(d);
  await saveDepartments(list);
  return NextResponse.json(d, { status: 201 });
}
