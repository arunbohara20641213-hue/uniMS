#include "Faculty.h"
#include <iomanip>
#include <algorithm>

Faculty::Faculty(std::string id, std::string name, std::string phone,
                 std::string email, std::string address, std::string dob,
                 std::string employeeId, std::string department,
                 std::string designation, double salary)
    : Person(std::move(id), std::move(name), std::move(phone),
             std::move(email), std::move(address), std::move(dob)),
      employeeId(std::move(employeeId)), department(std::move(department)),
      designation(std::move(designation)), salary(salary) {}

std::string Faculty::getEmployeeId() const { return employeeId; }
std::string Faculty::getDepartment() const { return department; }
std::string Faculty::getDesignation() const { return designation; }
double Faculty::getSalary() const { return salary; }
const std::vector<std::string>& Faculty::getCoursesTaught() const { return courseCodesTaught; }

void Faculty::setDepartment(const std::string& dept) { department = dept; }
void Faculty::setDesignation(const std::string& desig) { designation = desig; }
void Faculty::setSalary(double sal) { salary = sal; }

bool Faculty::assignCourse(const std::string& courseCode) {
    auto it = std::find(courseCodesTaught.begin(), courseCodesTaught.end(), courseCode);
    if (it != courseCodesTaught.end()) return false;
    courseCodesTaught.push_back(courseCode);
    return true;
}

bool Faculty::removeCourse(const std::string& courseCode) {
    auto it = std::find(courseCodesTaught.begin(), courseCodesTaught.end(), courseCode);
    if (it == courseCodesTaught.end()) return false;
    courseCodesTaught.erase(it);
    return true;
}

void Faculty::displayInfo() const {
    std::cout << "\n=== Faculty Info ===\n"
              << "ID:           " << id << "\n"
              << "Name:         " << name << "\n"
              << "Employee ID:  " << employeeId << "\n"
              << "Department:   " << department << "\n"
              << "Designation:  " << designation << "\n"
              << "Salary:       $" << std::fixed << std::setprecision(2) << salary << "\n"
              << "Phone:        " << phone << "\n"
              << "Email:        " << email << "\n"
              << "DOB:          " << dateOfBirth << "\n"
              << "Courses:      " << courseCodesTaught.size() << " course(s)\n";
}

std::string Faculty::getRole() const { return "Faculty"; }
