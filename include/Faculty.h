#ifndef FACULTY_H
#define FACULTY_H

#include "Person.h"
#include <vector>

class Faculty : public Person {
private:
    std::string employeeId;
    std::string department;
    std::string designation;
    double salary;
    std::vector<std::string> courseCodesTaught;

public:
    Faculty() = default;
    Faculty(std::string id, std::string name, std::string phone,
            std::string email, std::string address, std::string dob,
            std::string employeeId, std::string department,
            std::string designation, double salary);

    std::string getEmployeeId() const;
    std::string getDepartment() const;
    std::string getDesignation() const;
    double getSalary() const;
    const std::vector<std::string>& getCoursesTaught() const;

    void setDepartment(const std::string& dept);
    void setDesignation(const std::string& desig);
    void setSalary(double sal);

    bool assignCourse(const std::string& courseCode);
    bool removeCourse(const std::string& courseCode);

    void displayInfo() const override;
    std::string getRole() const override;
};

#endif
