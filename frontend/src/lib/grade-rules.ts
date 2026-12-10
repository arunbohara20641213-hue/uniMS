export function calculateLetterGrade(gpaPoints: number): string {
  if (gpaPoints >= 4.0) return "A";
  if (gpaPoints >= 3.7) return "A-";
  if (gpaPoints >= 3.3) return "B+";
  if (gpaPoints >= 3.0) return "B";
  if (gpaPoints >= 2.7) return "B-";
  if (gpaPoints >= 2.3) return "C+";
  if (gpaPoints >= 2.0) return "C";
  if (gpaPoints >= 1.7) return "C-";
  if (gpaPoints >= 1.3) return "D+";
  if (gpaPoints >= 1.0) return "D";
  if (gpaPoints >= 0.7) return "D-";
  return "F";
}

export function calculateGpaPoints(percentage: number): number {
  if (percentage >= 93) return 4.0;
  if (percentage >= 90) return 3.7;
  if (percentage >= 87) return 3.3;
  if (percentage >= 83) return 3.0;
  if (percentage >= 80) return 2.7;
  if (percentage >= 77) return 2.3;
  if (percentage >= 73) return 2.0;
  if (percentage >= 70) return 1.7;
  if (percentage >= 67) return 1.3;
  if (percentage >= 63) return 1.0;
  if (percentage >= 60) return 0.7;
  return 0;
}
