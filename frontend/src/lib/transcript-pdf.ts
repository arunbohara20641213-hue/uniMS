import type { AcademicTranscript, TranscriptEntry } from "./transcript";

function printableAscii(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "?");
}

function escapePdfText(value: string): string {
  return printableAscii(value).replace(/[\\()]/g, "\\$&");
}

function wrapLine(value: string, maximumLength = 92): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (word.length > maximumLength) {
      if (current) lines.push(current);
      current = "";
      for (let index = 0; index < word.length; index += maximumLength) {
        lines.push(word.slice(index, index + maximumLength));
      }
    } else if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maximumLength) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function formatEntry(entry: TranscriptEntry): string {
  const grade = entry.letterGrade
    ? `${entry.letterGrade} (${entry.gpaPoints?.toFixed(2) ?? "unverified"})`
    : entry.status;
  return `${entry.term} | ${entry.courseCode} - ${entry.courseTitle} | ${entry.credits} credits | ${grade}`;
}

function buildPageContent(lines: string[], page: number, pageCount: number): string {
  const commands = [
    "BT /F1 15 Tf 50 752 Td (University Management System - Academic Transcript) Tj ET",
    `BT /F1 9 Tf 50 734 Td (Page ${page} of ${pageCount}) Tj ET`,
  ];
  lines.forEach((line, index) => {
    const y = 714 - index * 14;
    commands.push(`BT /F1 10 Tf 50 ${y} Td (${escapePdfText(line)}) Tj ET`);
  });
  return `${commands.join("\n")}\n`;
}

export function generateTranscriptPdf(transcript: AcademicTranscript): Buffer {
  const lines = [
    `Student: ${transcript.student.name}`,
    `Roll number: ${transcript.student.rollNumber}`,
    `Department: ${transcript.student.department}`,
    `Current semester: ${transcript.student.semester}`,
    `Generated: ${new Date(transcript.generatedAt).toISOString().slice(0, 10)}`,
    "",
    "ACADEMIC HISTORY",
  ];

  if (transcript.terms.length === 0) lines.push("No enrollment records found.");
  for (const term of transcript.terms) {
    lines.push("", term.name);
    for (const entry of term.entries) lines.push(...wrapLine(formatEntry(entry)));
    lines.push(`Term GPA: ${term.gpa === null ? "N/A" : term.gpa.toFixed(2)} | Credits earned: ${term.earnedCredits}`);
  }
  lines.push(
    "",
    `Cumulative GPA: ${transcript.cumulativeGpa === null ? "N/A" : transcript.cumulativeGpa.toFixed(2)}`,
    `Total credits earned: ${transcript.earnedCredits}`,
  );
  if (transcript.unverifiedRecordCount > 0) {
    lines.push(`Records requiring review and excluded from GPA: ${transcript.unverifiedRecordCount}`);
  }

  const pageLines = 46;
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += pageLines) {
    pages.push(lines.slice(index, index + pageLines));
  }

  const fontId = 3 + pages.length * 2;
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  const pageReferences = pages.map((_, index) => `${3 + index * 2} 0 R`).join(" ");
  objects[2] = `<< /Type /Pages /Kids [${pageReferences}] /Count ${pages.length} >>`;

  pages.forEach((pageLinesForPage, index) => {
    const pageId = 3 + index * 2;
    const contentId = pageId + 1;
    const content = buildPageContent(pageLinesForPage, index + 1, pages.length);
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${Buffer.byteLength(content, "ascii")} >>\nstream\n${content}endstream`;
  });
  objects[fontId] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  let document = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = Buffer.byteLength(document, "ascii");
    document += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }

  const crossReferenceOffset = Buffer.byteLength(document, "ascii");
  document += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    document += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  document += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${crossReferenceOffset}\n%%EOF\n`;
  return Buffer.from(document, "ascii");
}
