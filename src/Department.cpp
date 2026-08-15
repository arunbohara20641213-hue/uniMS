#include "Department.h"
#include <algorithm>

Department::Department(std::string name, std::string hodId)
    : name(std::move(name)), hodId(std::move(hodId)) {}

std::string Department::getName() const { return name; }
std::string Department::getHodId() const { return hodId; }
void Department::setHodId(const std::string& id) { hodId = id; }

bool Department::addCourse(const std::string& courseCode) {
    if (hasCourse(courseCode)) return false;
    courseCodes.push_back(courseCode);
    return true;
}

bool Department::removeCourse(const std::string& courseCode) {
    auto it = std::find(courseCodes.begin(), courseCodes.end(), courseCode);
    if (it == courseCodes.end()) return false;
    courseCodes.erase(it);
    return true;
}

bool Department::hasCourse(const std::string& courseCode) const {
    return std::find(courseCodes.begin(), courseCodes.end(), courseCode) != courseCodes.end();
}

const std::vector<std::string>& Department::getCourses() const { return courseCodes; }

bool Department::addFaculty(const std::string& facultyId) {
    if (hasFaculty(facultyId)) return false;
    facultyIds.push_back(facultyId);
    return true;
}

bool Department::removeFaculty(const std::string& facultyId) {
    auto it = std::find(facultyIds.begin(), facultyIds.end(), facultyId);
    if (it == facultyIds.end()) return false;
    facultyIds.erase(it);
    return true;
}

bool Department::hasFaculty(const std::string& facultyId) const {
    return std::find(facultyIds.begin(), facultyIds.end(), facultyId) != facultyIds.end();
}

const std::vector<std::string>& Department::getFacultyIds() const { return facultyIds; }

bool Department::addStudent(const std::string& studentId) {
    if (hasStudent(studentId)) return false;
    studentIds.push_back(studentId);
    return true;
}

bool Department::removeStudent(const std::string& studentId) {
    auto it = std::find(studentIds.begin(), studentIds.end(), studentId);
    if (it == studentIds.end()) return false;
    studentIds.erase(it);
    return true;
}

bool Department::hasStudent(const std::string& studentId) const {
    return std::find(studentIds.begin(), studentIds.end(), studentId) != studentIds.end();
}

const std::vector<std::string>& Department::getStudentIds() const { return studentIds; }

void Department::displayInfo() const {
    std::cout << "\n=== Department Info ===\n"
              << "Name:        " << name << "\n"
              << "HOD ID:      " << (hodId.empty() ? "Not assigned" : hodId) << "\n"
              << "Courses:     " << courseCodes.size() << "\n"
              << "Faculty:     " << facultyIds.size() << "\n"
              << "Students:    " << studentIds.size() << "\n";
}
