import { NextResponse, NextRequest } from "next/server";
import { verifyToken, requireRole } from "@/lib/auth";
import { getFees, saveFees } from "@/lib/data";
import { isValidNotificationDate, publishStudentNotifications } from "@/lib/notifications";
import { totalDue } from "@/lib/fee-calculations";

async function getUser(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET() {
  return NextResponse.json(await getFees());
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user || !requireRole(user, ["Admin"]))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { studentId, type, amount, dueDate } = await req.json();
  const list = await getFees();
  let fee = list.find(f => f.studentId === studentId);
  if (!fee) {
    fee = { studentId, structure: { tuitionFee: 0, labFee: 0, libraryFee: 0, sportsFee: 0, otherFees: 0 }, payments: [], dueDate: "" };
    list.push(fee);
  }
  if (type === "Tuition") fee.structure.tuitionFee += amount;
  else if (type === "Lab") fee.structure.labFee += amount;
  else if (type === "Library") fee.structure.libraryFee += amount;
  else if (type === "Sports") fee.structure.sportsFee += amount;
  else fee.structure.otherFees += amount;
  if (dueDate) fee.dueDate = dueDate;
  await saveFees(list);
  const totalPaid = fee.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = totalDue(fee.structure) - totalPaid;
  if (typeof dueDate === "string" && isValidNotificationDate(dueDate) && balance > 0) {
    await publishStudentNotifications([studentId], {
      category: "fee",
      title: "Fee due reminder",
      message: `A fee balance of ${balance.toFixed(2)} is due by ${dueDate}. Review your fee account.`,
      createdByUserId: user.id,
      eventDate: dueDate,
      referenceId: studentId,
    });
  }
  return NextResponse.json(fee, { status: 201 });
}
