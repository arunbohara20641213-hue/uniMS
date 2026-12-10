import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedTranscript } from "@/lib/transcript-access";

type RouteContext = { params: Promise<{ studentId: string }> };

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { studentId } = await params;
  const result = await getAuthorizedTranscript(req, studentId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result.transcript, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
