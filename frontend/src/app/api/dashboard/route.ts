import { NextResponse } from "next/server";
import { getStudents, getFaculty, getCourses, getEnrollments, getDepartments, getGradeBooks, getAttendanceRecords, getFees } from "@/lib/data";

export async function GET() {
  const [students, faculty, courses, enrollments, depts, gradebooks, attendance, fees] = await Promise.all([
    getStudents(), getFaculty(), getCourses(), getEnrollments(), getDepartments(), getGradeBooks(), getAttendanceRecords(), getFees(),
  ]);

  const lowAttendance = attendance.filter(a => {
    const total = a.records.length;
    if (total === 0) return false;
    const effective = a.records.filter(r => r.status === 0 || r.status === 2 || r.status === 3).length;
    return (effective / total) * 100 < 75;
  }).length;

  const outstandingFees = fees.filter(f => {
    const totalDue = f.structure.tuitionFee + f.structure.labFee + f.structure.libraryFee + f.structure.sportsFee + f.structure.otherFees;
    const totalPaid = f.payments.reduce((s, p) => s + p.amount, 0);
    return totalDue - totalPaid > 0.001;
  }).length;

  const pendingGrades = gradebooks.filter(g => !g.finalized).length;

  return NextResponse.json({
    totalStudents: students.length,
    totalFaculty: faculty.length,
    totalCourses: courses.length,
    totalEnrollments: enrollments.length,
    totalDepartments: depts.length,
    lowAttendance,
    outstandingFees,
    pendingGrades,
  });
}
