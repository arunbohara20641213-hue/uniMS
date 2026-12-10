import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getGradeBooks, saveGradeBooks } from "@/lib/data";
import { calculateGpaPoints, calculateLetterGrade } from "@/lib/grade-rules";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

function calcPercentage(components: { maxScore: number; weight: number; scoreEarned: number; isEntered: boolean }[]): number | null {
  let earned = 0, total = 0, allEntered = true;
  for (const c of components) {
    if (!c.isEntered) { allEntered = false; continue; }
    earned += (c.scoreEarned / c.maxScore) * c.weight;
    total += c.weight;
  }
  if (total === 0) return null;
  const pct = (earned / total) * 100;
  return allEntered ? pct : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const { enrollmentId } = await params;
  const list = await getGradeBooks();
  const g = list.find(x => x.enrollmentId === enrollmentId);
  if (!g) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pct = calcPercentage(g.components);
  if (pct !== null && !g.finalized) {
    const gpa = calculateGpaPoints(pct);
    g.finalGrade = { letterGrade: calculateLetterGrade(gpa), gpaPoints: gpa, percentage: pct };
  }

  return NextResponse.json({ ...g, currentPercentage: pct });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin", "Faculty"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { enrollmentId } = await params;
  const body = await req.json();
  const list = await getGradeBooks();
  const idx = list.findIndex(x => x.enrollmentId === enrollmentId);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "finalize") {
    const pct = calcPercentage(list[idx].components);
    if (pct === null) return NextResponse.json({ error: "All components must be entered" }, { status: 400 });
    const gpa = calculateGpaPoints(pct);
    list[idx].finalized = true;
    list[idx].finalGrade = { letterGrade: calculateLetterGrade(gpa), gpaPoints: gpa, percentage: pct };
  } else if (body.action === "addComponent") {
    list[idx].components.push(body.component);
  } else if (body.action === "enterScore") {
    const comp = list[idx].components.find(c => c.name === body.componentName);
    if (!comp) return NextResponse.json({ error: "Component not found" }, { status: 404 });
    comp.scoreEarned = body.score;
    comp.isEntered = true;
  }

  await saveGradeBooks(list);
  return NextResponse.json(list[idx]);
}
