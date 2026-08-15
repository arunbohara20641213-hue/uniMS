#include "Student.h"
#include <iomanip>
#include <algorithm>

Student::Student(std::string id, std::string name, std::string phone,
                 std::string email, std::string address, std::string dob,
                 std::string rollNumber, std::string department, int semester)
    : Person(std::move(id), std::move(name), std::move(phone),
             std::move(email), std::move(address), std::move(dob)),
      rollNumber(std::move(rollNumber)), department(std::move(department)),
      semester(semester), cgpa(0.0) {}

std::string Student::getRollNumber() const { return rollNumber; }
std::string Student::getDepartment() const { return department; }
int Student::getSemester() const { return semester; }
double Student::getCgpa() const { return cgpa; }
const std::vector<std::string>& Student::getEnrolledCourses() const { return enrolledCourseCodes; }

void Student::setDepartment(const std::string& dept) { department = dept; }
void Student::setSemester(int sem) { semester = sem; }
void Student::setCgpa(double gpa) { cgpa = gpa; }

bool Student::enrollCourse(const std::string& courseCode) {
    auto it = std::find(enrolledCourseCodes.begin(), enrolledCourseCodes.end(), courseCode);
    if (it != enrolledCourseCodes.end()) return false;
    enrolledCourseCodes.push_back(courseCode);
    return true;
}

bool Student::dropCourse(const std::string& courseCode) {
    auto it = std::find(enrolledCourseCodes.begin(), enrolledCourseCodes.end(), courseCode);
    if (it == enrolledCourseCodes.end()) return false;
    enrolledCourseCodes.erase(it);
    return true;
}

double Student::calculateGpa() const {
    return cgpa;
}

void Student::displayInfo() const {
    std::cout << "\n=== Student Info ===\n"
              << "ID:           " << id << "\n"
              << "Name:         " << name << "\n"
              << "Roll Number:  " << rollNumber << "\n"
              << "Department:   " << department << "\n"
              << "Semester:     " << semester << "\n"
              << "CGPA:         " << std::fixed << std::setprecision(2) << cgpa << "\n"
              << "Phone:        " << phone << "\n"
              << "Email:        " << email << "\n"
              << "DOB:          " << dateOfBirth << "\n"
              << "Enrolled:     " << enrolledCourseCodes.size() << " course(s)\n";
}

std::string Student::getRole() const { return "Student"; }
