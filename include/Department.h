#ifndef DEPARTMENT_H
#define DEPARTMENT_H

#include <string>
#include <vector>
#include <iostream>

class Department {
private:
    std::string name;
    std::string hodId; // faculty ID of Head of Department
    std::vector<std::string> courseCodes;
    std::vector<std::string> facultyIds;
    std::vector<std::string> studentIds;

public:
    Department() = default;
    explicit Department(std::string name, std::string hodId = "");

    std::string getName() const;
    std::string getHodId() const;

    void setHodId(const std::string& id);

    bool addCourse(const std::string& courseCode);
    bool removeCourse(const std::string& courseCode);
    bool hasCourse(const std::string& courseCode) const;
    const std::vector<std::string>& getCourses() const;

    bool addFaculty(const std::string& facultyId);
    bool removeFaculty(const std::string& facultyId);
    bool hasFaculty(const std::string& facultyId) const;
    const std::vector<std::string>& getFacultyIds() const;

    bool addStudent(const std::string& studentId);
    bool removeStudent(const std::string& studentId);
    bool hasStudent(const std::string& studentId) const;
    const std::vector<std::string>& getStudentIds() const;

    void displayInfo() const;
};

#endif
