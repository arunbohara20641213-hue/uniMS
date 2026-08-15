import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getDepartments, saveDepartments } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const list = await getDepartments();
  const d = list.find(x => x.name === decodeURIComponent(name));
  if (!d) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(d);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { name } = await params;
  const body = await req.json();
  const list = await getDepartments();
  const idx = list.findIndex(x => x.name === decodeURIComponent(name));
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  list[idx] = { ...list[idx], ...body, name: list[idx].name };
  await saveDepartments(list);
  return NextResponse.json(list[idx]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const user = await getUser(_req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { name } = await params;
  let list = await getDepartments();
  list = list.filter(x => x.name !== decodeURIComponent(name));
  await saveDepartments(list);
  return NextResponse.json({ success: true });
}
