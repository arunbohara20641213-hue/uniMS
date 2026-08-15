#include "Course.h"
#include <iomanip>
#include <algorithm>

Course::Course(std::string courseCode, std::string title, int credits,
               std::string department, int maxCapacity)
    : courseCode(std::move(courseCode)), title(std::move(title)),
      credits(credits), department(std::move(department)),
      maxCapacity(maxCapacity) {}

std::string Course::getCourseCode() const { return courseCode; }
std::string Course::getTitle() const { return title; }
int Course::getCredits() const { return credits; }
std::string Course::getDepartment() const { return department; }
std::string Course::getInstructorId() const { return instructorId; }
int Course::getMaxCapacity() const { return maxCapacity; }
int Course::getEnrolledCount() const { return static_cast<int>(enrolledStudentIds.size()); }
bool Course::isFull() const { return enrolledStudentIds.size() >= static_cast<size_t>(maxCapacity); }
const std::vector<std::string>& Course::getEnrolledStudents() const { return enrolledStudentIds; }

void Course::setTitle(const std::string& t) { title = t; }
void Course::setCredits(int c) { credits = c; }
void Course::setDepartment(const std::string& d) { department = d; }
void Course::setInstructorId(const std::string& id) { instructorId = id; }
void Course::setMaxCapacity(int cap) { maxCapacity = cap; }

bool Course::enrollStudent(const std::string& studentId) {
    if (isFull()) return false;
    if (isStudentEnrolled(studentId)) return false;
    enrolledStudentIds.push_back(studentId);
    return true;
}

bool Course::dropStudent(const std::string& studentId) {
    auto it = std::find(enrolledStudentIds.begin(), enrolledStudentIds.end(), studentId);
    if (it == enrolledStudentIds.end()) return false;
    enrolledStudentIds.erase(it);
    return true;
}

bool Course::isStudentEnrolled(const std::string& studentId) const {
    return std::find(enrolledStudentIds.begin(), enrolledStudentIds.end(), studentId)
           != enrolledStudentIds.end();
}

void Course::displayInfo() const {
    std::cout << "\n=== Course Info ===\n"
              << "Code:       " << courseCode << "\n"
              << "Title:      " << title << "\n"
              << "Credits:    " << credits << "\n"
              << "Department: " << department << "\n"
              << "Instructor: " << (instructorId.empty() ? "Not assigned" : instructorId) << "\n"
              << "Capacity:   " << enrolledStudentIds.size() << "/" << maxCapacity << "\n";
}
