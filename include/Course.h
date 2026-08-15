#ifndef COURSE_H
#define COURSE_H

#include <string>
#include <vector>
#include <iostream>

class Course {
private:
    std::string courseCode;
    std::string title;
    int credits;
    std::string department;
    std::string instructorId; // faculty ID
    int maxCapacity;
    std::vector<std::string> enrolledStudentIds;

public:
    Course() = default;
    Course(std::string courseCode, std::string title, int credits,
           std::string department, int maxCapacity);

    std::string getCourseCode() const;
    std::string getTitle() const;
    int getCredits() const;
    std::string getDepartment() const;
    std::string getInstructorId() const;
    int getMaxCapacity() const;
    int getEnrolledCount() const;
    bool isFull() const;
    const std::vector<std::string>& getEnrolledStudents() const;

    void setTitle(const std::string& t);
    void setCredits(int c);
    void setDepartment(const std::string& d);
    void setInstructorId(const std::string& id);
    void setMaxCapacity(int cap);

    bool enrollStudent(const std::string& studentId);
    bool dropStudent(const std::string& studentId);
    bool isStudentEnrolled(const std::string& studentId) const;

    void displayInfo() const;
};

#endif
