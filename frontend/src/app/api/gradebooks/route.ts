import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getGradeBooks, saveGradeBooks } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getGradeBooks());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin", "Faculty"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const list = await getGradeBooks();
  const idx = list.findIndex(g => g.enrollmentId === body.enrollmentId);
  if (idx !== -1) {
    // merge: add component
    list[idx].components.push(body.component);
    await saveGradeBooks(list);
    return NextResponse.json(list[idx]);
  }
  const gb = { enrollmentId: body.enrollmentId, components: [body.component], finalized: false, finalGrade: null };
  list.push(gb);
  await saveGradeBooks(list);
  return NextResponse.json(gb, { status: 201 });
}
