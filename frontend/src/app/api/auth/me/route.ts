import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getUsers } from "@/lib/data";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return NextResponse.json({ user: null });
  const payload = await verifyToken(token);
  if (!payload) return NextResponse.json({ user: null });
  const users = await getUsers();
  const user = users.find((u) => u.id === payload.id);
  return NextResponse.json({
    user: {
      id: payload.id,
      name: payload.name,
      role: payload.role,
      linkedId: user?.linkedId || "",
    },
  });
}
