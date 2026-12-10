import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedTranscript } from "@/lib/transcript-access";
import { generateTranscriptPdf } from "@/lib/transcript-pdf";

type RouteContext = { params: Promise<{ studentId: string }> };

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { studentId } = await params;
  const result = await getAuthorizedTranscript(req, studentId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const pdf = generateTranscriptPdf(result.transcript);
  const filename = `transcript-${result.transcript.student.rollNumber}`
    .replace(/[^A-Za-z0-9._-]/g, "_");
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      "Content-Type": "application/pdf",
    },
  });
}
