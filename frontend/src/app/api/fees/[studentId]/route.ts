import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getFees, saveFees } from "@/lib/data";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

function totalDue(s: { tuitionFee: number; labFee: number; libraryFee: number; sportsFee: number; otherFees: number }) {
  return s.tuitionFee + s.labFee + s.libraryFee + s.sportsFee + s.otherFees;
}

export async function GET(_req: Request, { params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  const list = await getFees();
  const fee = list.find(f => f.studentId === studentId);
  if (!fee) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const totalPaid = fee.payments.reduce((s, p) => s + p.amount, 0);
  const total = totalDue(fee.structure);
  return NextResponse.json({ ...fee, totalDue: total, totalPaid, balance: total - totalPaid });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ studentId: string }> }) {
  const user = await getUser(req);
  if (!requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { studentId } = await params;
  const body = await req.json();
  const list = await getFees();
  const fee = list.find(f => f.studentId === studentId);
  if (!fee) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "pay") {
    const receiptNo = "RCP" + (fee.payments.length + 1);
    fee.payments.push({ date: body.date, amount: body.amount, method: body.method || "Cash", receiptNo, notes: body.notes || "" });
  }

  await saveFees(list);
  const totalPaid = fee.payments.reduce((s, p) => s + p.amount, 0);
  const total = totalDue(fee.structure);
  return NextResponse.json({ ...fee, totalDue: total, totalPaid, balance: total - totalPaid });
}
