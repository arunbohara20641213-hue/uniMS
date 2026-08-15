#ifndef STUDENT_H
#define STUDENT_H

#include "Person.h"
#include <vector>

class Student : public Person {
private:
    std::string rollNumber;
    std::string department;
    int semester;
    double cgpa;
    std::vector<std::string> enrolledCourseCodes;

public:
    Student() = default;
    Student(std::string id, std::string name, std::string phone,
            std::string email, std::string address, std::string dob,
            std::string rollNumber, std::string department, int semester);

    std::string getRollNumber() const;
    std::string getDepartment() const;
    int getSemester() const;
    double getCgpa() const;
    const std::vector<std::string>& getEnrolledCourses() const;

    void setDepartment(const std::string& dept);
    void setSemester(int sem);
    void setCgpa(double gpa);

    bool enrollCourse(const std::string& courseCode);
    bool dropCourse(const std::string& courseCode);
    double calculateGpa() const;

    void displayInfo() const override;
    std::string getRole() const override;
};

#endif
