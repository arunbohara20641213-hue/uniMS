import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getTranscript } from "./[studentId]/route";
import { GET as getTranscriptPdf } from "./[studentId]/pdf/route";
import { getAuthorizedTranscript } from "@/lib/transcript-access";
import { canAccessTranscript, type TranscriptRequestUser } from "@/lib/transcript-request-user";
import type { AcademicTranscript } from "@/lib/transcript";

vi.mock("@/lib/transcript-access", () => ({
  getAuthorizedTranscript: vi.fn(),
}));

const transcript: AcademicTranscript = {
  student: {
    id: "student-1",
    name: "Test Student",
    rollNumber: "ROLL-1",
    department: "Computer Science",
    semester: 4,
  },
  terms: [],
  cumulativeGpa: null,
  earnedCredits: 0,
  unverifiedRecordCount: 0,
  generatedAt: "2026-12-10T00:00:00.000Z",
};

function request(): NextRequest {
  return new NextRequest("http://localhost/api/transcripts/student-1");
}

function user(role: TranscriptRequestUser["role"], linkedId = ""): TranscriptRequestUser {
  return { id: `${role.toLowerCase()}-1`, name: "Test User", role, linkedId };
}

describe("transcript access policy", () => {
  it("allows administrators and the linked student, but rejects other roles and accounts", () => {
    expect(canAccessTranscript(user("Admin"), "student-1")).toBe(true);
    expect(canAccessTranscript(user("Student", "student-1"), "student-1")).toBe(true);
    expect(canAccessTranscript(user("Student", "student-2"), "student-1")).toBe(false);
    expect(canAccessTranscript(user("Faculty", "faculty-1"), "student-1")).toBe(false);
    expect(canAccessTranscript(null, "student-1")).toBe(false);
  });
});

describe("transcript endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns authorization failures without disclosing transcript records", async () => {
    vi.mocked(getAuthorizedTranscript).mockResolvedValue({
      ok: false,
      status: 403,
      error: "You cannot access this transcript.",
    });

    const response = await getTranscript(request(), { params: Promise.resolve({ studentId: "student-1" }) });
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "You cannot access this transcript." });
  });

  it("returns private JSON and a downloadable PDF for an authorized transcript", async () => {
    vi.mocked(getAuthorizedTranscript).mockResolvedValue({ ok: true, transcript });

    const jsonResponse = await getTranscript(request(), { params: Promise.resolve({ studentId: "student-1" }) });
    expect(jsonResponse.status).toBe(200);
    expect(jsonResponse.headers.get("Cache-Control")).toBe("private, no-store");
    await expect(jsonResponse.json()).resolves.toEqual(transcript);

    const pdfResponse = await getTranscriptPdf(request(), { params: Promise.resolve({ studentId: "student-1" }) });
    expect(pdfResponse.status).toBe(200);
    expect(pdfResponse.headers.get("Content-Type")).toBe("application/pdf");
    expect(pdfResponse.headers.get("Content-Disposition")).toContain("transcript-ROLL-1.pdf");
    expect(pdfResponse.headers.get("Cache-Control")).toBe("private, no-store");
    const pdf = Buffer.from(await pdfResponse.arrayBuffer()).toString("ascii");
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain("Test Student");
  });
});
