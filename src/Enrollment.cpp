#include "Enrollment.h"
#include <unordered_map>

Enrollment::Enrollment(std::string enrollmentId, std::string studentId,
                       std::string courseCode, std::string enrollmentDate)
    : enrollmentId(std::move(enrollmentId)), studentId(std::move(studentId)),
      courseCode(std::move(courseCode)), enrollmentDate(std::move(enrollmentDate)),
      status(EnrollmentStatus::Active) {}

std::string Enrollment::getEnrollmentId() const { return enrollmentId; }
std::string Enrollment::getStudentId() const { return studentId; }
std::string Enrollment::getCourseCode() const { return courseCode; }
std::string Enrollment::getEnrollmentDate() const { return enrollmentDate; }
std::string Enrollment::getGrade() const { return grade; }
EnrollmentStatus Enrollment::getStatus() const { return status; }

std::string Enrollment::getStatusString() const {
    switch (status) {
        case EnrollmentStatus::Active:   return "Active";
        case EnrollmentStatus::Dropped:  return "Dropped";
        case EnrollmentStatus::Completed: return "Completed";
        default: return "Unknown";
    }
}

void Enrollment::setGrade(const std::string& g) { grade = g; }
void Enrollment::setStatus(EnrollmentStatus s) { status = s; }
void Enrollment::setEnrollmentDate(const std::string& d) { enrollmentDate = d; }

int Enrollment::getGradePoints(int credits) const {
    static const std::unordered_map<std::string, double> gradeMap = {
        {"A+", 4.0}, {"A", 4.0}, {"A-", 3.7},
        {"B+", 3.3}, {"B", 3.0}, {"B-", 2.7},
        {"C+", 2.3}, {"C", 2.0}, {"C-", 1.7},
        {"D+", 1.3}, {"D", 1.0}, {"F", 0.0}
    };
    auto it = gradeMap.find(grade);
    if (it == gradeMap.end()) return 0;
    return static_cast<int>(it->second * credits * 100); // scaled to avoid floating issues
}

void Enrollment::displayInfo() const {
    std::cout << "EnrollID: " << enrollmentId
              << " | Student: " << studentId
              << " | Course: " << courseCode
              << " | Date: " << enrollmentDate
              << " | Grade: " << (grade.empty() ? "N/A" : grade)
              << " | Status: " << getStatusString() << "\n";
}
