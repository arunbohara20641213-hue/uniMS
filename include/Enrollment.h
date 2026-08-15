#ifndef ENROLLMENT_H
#define ENROLLMENT_H

#include <string>
#include <iostream>

enum class EnrollmentStatus { Active, Dropped, Completed };

class Enrollment {
private:
    std::string enrollmentId;
    std::string studentId;
    std::string courseCode;
    std::string enrollmentDate; // YYYY-MM-DD
    std::string grade;          // A, B+, C-, etc. — empty if not graded
    EnrollmentStatus status;

public:
    Enrollment() = default;
    Enrollment(std::string enrollmentId, std::string studentId,
               std::string courseCode, std::string enrollmentDate);

    std::string getEnrollmentId() const;
    std::string getStudentId() const;
    std::string getCourseCode() const;
    std::string getEnrollmentDate() const;
    std::string getGrade() const;
    EnrollmentStatus getStatus() const;
    std::string getStatusString() const;

    void setGrade(const std::string& g);
    void setStatus(EnrollmentStatus s);
    void setEnrollmentDate(const std::string& d);

    int getGradePoints(int credits) const;

    void displayInfo() const;
};

#endif
