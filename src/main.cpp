#include <iostream>
#include <memory>

#include "University.h"
#include "Student.h"
#include "Faculty.h"
#include "Course.h"
#include "Enrollment.h"
#include "Department.h"
#include "GradeBook.h"
#include "Attendance.h"
#include "Fees.h"
#include "MenuHelper.h"
#include "Utils.h"

// ============================================================
//  People Management
// ============================================================

static void addStudentUi(University& uni) {
    std::string id, name, phone, email, addr, dob, roll, dept;
    int sem;

    menu::readForm("Add Student", {
        {"ID: ", &id, true},
        {"Name: ", &name, true},
        {"Phone: ", &phone},
        {"Email: ", &email},
        {"Address: ", &addr},
        {"DOB (YYYY-MM-DD): ", &dob, false, true},
        {"Roll Number: ", &roll, true},
        {"Department: ", &dept, true},
    }, {{"Semester: ", &sem, 1}});

    if (uni.findStudent(id)) {
        std::cout << "Duplicate ID.\n";
        return;
    }

    if (uni.addStudent(std::make_unique<Student>(id, name, phone, email, addr, dob,
                                                  roll, dept, sem)))
        std::cout << "Student added.\n";
    else
        std::cout << "Failed to add student.\n";
}

static void removeStudentUi(University& uni) {
    std::string id = menu::readNonEmpty("Student ID: ");
    if (uni.findStudent(id)) {
        if (menu::confirm("Remove " + id)) {
            if (uni.removeStudent(id))
                std::cout << "Student removed.\n";
            else
                std::cout << "Failed to remove.\n";
        }
    } else {
        std::cout << "Student not found.\n";
    }
}

static void addFacultyUi(University& uni) {
    std::string id, name, phone, email, addr, dob, empId, dept, desig;
    double salary;

    menu::readForm("Add Faculty", {
        {"ID: ", &id, true},
        {"Name: ", &name, true},
        {"Phone: ", &phone},
        {"Email: ", &email},
        {"Address: ", &addr},
        {"DOB (YYYY-MM-DD): ", &dob, false, true},
        {"Employee ID: ", &empId, true},
        {"Department: ", &dept, true},
        {"Designation: ", &desig, true},
    }, {}, {{"Salary: $", &salary, 0}});

    if (uni.findFaculty(id)) {
        std::cout << "Duplicate ID.\n";
        return;
    }

    if (uni.addFaculty(std::make_unique<Faculty>(id, name, phone, email, addr, dob,
                                                  empId, dept, desig, salary)))
        std::cout << "Faculty added.\n";
    else
        std::cout << "Failed to add faculty.\n";
}

static void removeFacultyUi(University& uni) {
    std::string id = menu::readNonEmpty("Faculty ID: ");
    if (uni.findFaculty(id)) {
        if (menu::confirm("Remove " + id)) {
            if (uni.removeFaculty(id))
                std::cout << "Faculty removed.\n";
            else
                std::cout << "Failed to remove.\n";
        }
    } else {
        std::cout << "Faculty not found.\n";
    }
}

// ============================================================
//  Academic Management
// ============================================================

static void addCourseUi(University& uni) {
    std::string code, title, dept;
    int credits, cap;

    menu::readForm("Add Course", {
        {"Course Code: ", &code, true},
        {"Title: ", &title, true},
        {"Department: ", &dept, true},
    }, {{"Credits: ", &credits, 1, 6}, {"Max Capacity: ", &cap, 1, 500}});

    if (uni.findCourse(code)) {
        std::cout << "Duplicate code.\n";
        return;
    }

    if (uni.addCourse(std::make_unique<Course>(code, title, credits, dept, cap)))
        std::cout << "Course added.\n";
    else
        std::cout << "Failed to add course.\n";
}

static void removeCourseUi(University& uni) {
    std::string code = menu::readNonEmpty("Course Code: ");
    if (uni.findCourse(code)) {
        if (menu::confirm("Remove " + code)) {
            if (uni.removeCourse(code))
                std::cout << "Course removed.\n";
            else
                std::cout << "Failed to remove.\n";
        }
    } else {
        std::cout << "Course not found.\n";
    }
}

static void addDepartmentUi(University& uni) {
    std::string name = menu::readNonEmpty("Department Name: ");
    if (uni.addDepartment(std::make_unique<Department>(name)))
        std::cout << "Department added.\n";
    else
        std::cout << "Department already exists.\n";
}

static void enrollStudentUi(University& uni) {
    std::string studentId = menu::readNonEmpty("Student ID: ");
    if (!uni.findStudent(studentId)) {
        std::cout << "Student not found.\n";
        return;
    }
    std::string courseCode = menu::readNonEmpty("Course Code: ");
    if (!uni.findCourse(courseCode)) {
        std::cout << "Course not found.\n";
        return;
    }
    std::string date = menu::readDate("Date (YYYY-MM-DD): ");
    std::cout << uni.enrollStudent(studentId, courseCode, date) << "\n";
}

static void dropEnrollmentUi(University& uni) {
    std::string id = menu::readNonEmpty("Enrollment ID: ");
    if (uni.dropEnrollment(id))
        std::cout << "Enrollment dropped.\n";
    else
        std::cout << "Enrollment not found.\n";
}

// ============================================================
//  Assignments
// ============================================================

static void assignInstructorUi(University& uni) {
    std::string courseCode = menu::readNonEmpty("Course Code: ");
    std::string facultyId = menu::readNonEmpty("Faculty ID: ");
    if (uni.assignInstructor(courseCode, facultyId))
        std::cout << "Instructor assigned.\n";
    else
        std::cout << "Course or Faculty not found.\n";
}

static void assignHodUi(University& uni) {
    std::string deptName = menu::readNonEmpty("Department: ");
    std::string facultyId = menu::readNonEmpty("Faculty ID: ");
    if (uni.assignHod(deptName, facultyId))
        std::cout << "HOD assigned.\n";
    else
        std::cout << "Department or Faculty not found.\n";
}

// ============================================================
//  Listings
// ============================================================

static void listStudents(University& uni) {
    if (uni.getStudentCount() == 0) {
        std::cout << "No students.\n";
        return;
    }
    std::vector<std::string> headers{"ID", "Name", "Roll", "Dept", "Sem", "CGPA"};
    std::vector<std::vector<std::string>> rows;
    for (const auto& s : uni.getStudents()) {
        rows.push_back({s->getId(), s->getName(), s->getRollNumber(),
                        s->getDepartment(), std::to_string(s->getSemester()),
                        std::to_string(s->getCgpa())});
    }
    menu::printTable(headers, rows, 16);
}

static void listFaculty(University& uni) {
    if (uni.getFacultyCount() == 0) {
        std::cout << "No faculty.\n";
        return;
    }
    std::vector<std::string> headers{"ID", "Name", "Emp ID", "Dept", "Desig", "Salary"};
    std::vector<std::vector<std::string>> rows;
    for (const auto& f : uni.getFaculty()) {
        rows.push_back({f->getId(), f->getName(), f->getEmployeeId(),
                        f->getDepartment(), f->getDesignation(),
                        "$" + std::to_string(static_cast<int>(f->getSalary()))});
    }
    menu::printTable(headers, rows, 16);
}

static void listCourses(University& uni) {
    if (uni.getCourseCount() == 0) {
        std::cout << "No courses.\n";
        return;
    }
    std::vector<std::string> headers{"Code", "Title", "Credits", "Dept", "Cap"};
    std::vector<std::vector<std::string>> rows;
    for (const auto& c : uni.getCourses()) {
        rows.push_back({c->getCourseCode(), c->getTitle(),
                        std::to_string(c->getCredits()), c->getDepartment(),
                        std::to_string(c->getEnrolledCount()) + "/" +
                        std::to_string(c->getMaxCapacity())});
    }
    menu::printTable(headers, rows, 18);
}

static void listDepartments(University& uni) {
    if (uni.getDepartmentCount() == 0) {
        std::cout << "No departments.\n";
        return;
    }
    std::vector<std::string> headers{"Name", "HOD", "Courses", "Faculty", "Students"};
    std::vector<std::vector<std::string>> rows;
    for (const auto& d : uni.getDepartments()) {
        rows.push_back({d->getName(),
                        d->getHodId().empty() ? "-" : d->getHodId(),
                        std::to_string(d->getCourses().size()),
                        std::to_string(d->getFacultyIds().size()),
                        std::to_string(d->getStudentIds().size())});
    }
    menu::printTable(headers, rows, 16);
}

static void listEnrollments(University& uni) {
    if (uni.getEnrollmentCount() == 0) {
        std::cout << "No enrollments.\n";
        return;
    }
    std::vector<std::string> headers{"Enroll ID", "Student", "Course", "Date", "Grade", "Status"};
    std::vector<std::vector<std::string>> rows;
    for (const auto& e : uni.getEnrollments()) {
        rows.push_back({e->getEnrollmentId(), e->getStudentId(), e->getCourseCode(),
                        e->getEnrollmentDate(),
                        e->getGrade().empty() ? "-" : e->getGrade(),
                        e->getStatusString()});
    }
    menu::printTable(headers, rows, 14);
}

static void searchStudentsUi(University& uni) {
    std::string q = menu::readString("Search: ");
    auto results = uni.searchStudents(q);
    if (results.empty()) {
        std::cout << "No matches.\n";
        return;
    }
    for (auto* s : results) s->displayInfo();
}

// ============================================================
//  GradeBook, Attendance, Fees
// ============================================================

static void addGradeComponentUi(University& uni) {
    std::string enrollmentId = menu::readNonEmpty("Enrollment ID: ");
    std::string name = menu::readNonEmpty("Component Name: ");
    double maxScore, weight, score;
    std::cout << "Max Score: "; std::cin >> maxScore; std::cin.ignore();
    std::cout << "Weight (0-1): "; std::cin >> weight; std::cin.ignore();
    std::cout << "Score Earned: "; std::cin >> score; std::cin.ignore();

    std::string result = uni.addGradeComponent(enrollmentId, name, score, maxScore, weight);
    std::cout << result << "\n";
}

static void finalizeGradeBookUi(University& uni) {
    std::string enrollmentId = menu::readNonEmpty("Enrollment ID: ");
    if (uni.finalizeGradeBook(enrollmentId))
        std::cout << "Grade finalized.\n";
    else
        std::cout << "Failed to finalize (all components must be entered).\n";
}

static void viewGradeBookUi(University& uni) {
    std::string enrollmentId = menu::readNonEmpty("Enrollment ID: ");
    auto* gb = uni.findGradeBook(enrollmentId);
    if (gb) gb->displayInfo();
    else std::cout << "GradeBook not found.\n";
}

static void markAttendanceUi(University& uni) {
    std::string enrollmentId = menu::readNonEmpty("Enrollment ID: ");
    std::string date = menu::readDate("Date (YYYY-MM-DD): ");
    int status = menu::readInt("Status (0=Present,1=Absent,2=Late,3=Excused): ", 0, 3);
    if (uni.markAttendance(enrollmentId, date, status))
        std::cout << "Attendance recorded.\n";
    else
        std::cout << "Failed (duplicate date or invalid enrollment).\n";
}

static void viewAttendanceUi(University& uni) {
    std::string enrollmentId = menu::readNonEmpty("Enrollment ID: ");
    auto* att = uni.findAttendance(enrollmentId);
    if (att) att->displayInfo();
    else std::cout << "Attendance not found for this enrollment.\n";
}

static void addFeeChargeUi(University& uni) {
    std::string studentId = menu::readNonEmpty("Student ID: ");
    if (!uni.findStudent(studentId)) {
        std::cout << "Student not found.\n";
        return;
    }
    std::cout << "Fee Type (Tuition/Lab/Library/Sports/Other): ";
    std::string type; std::getline(std::cin, type);
    double amount;
    std::cout << "Amount: $"; std::cin >> amount; std::cin.ignore();
    std::string dueDate = menu::readDate("Due Date (YYYY-MM-DD): ");
    if (uni.addFeeCharge(studentId, type, amount, dueDate))
        std::cout << "Fee charge added.\n";
    else
        std::cout << "Failed.\n";
}

static void makePaymentUi(University& uni) {
    std::string studentId = menu::readNonEmpty("Student ID: ");
    double amount;
    std::cout << "Amount: $"; std::cin >> amount; std::cin.ignore();
    std::string date = menu::readDate("Date (YYYY-MM-DD): ");
    std::string method = menu::readNonEmpty("Method (Cash/Card/Bank Transfer): ");
    if (uni.makePayment(studentId, amount, date, method))
        std::cout << "Payment recorded.\n";
    else
        std::cout << "Failed (student fee account not found).\n";
}

static void viewFeeStatementUi(University& uni) {
    std::string studentId = menu::readNonEmpty("Student ID: ");
    auto* fee = uni.findFees(studentId);
    if (fee) fee->displayInfo();
    else std::cout << "No fee records for this student.\n";
}

// ============================================================
//  Sub-menus
// ============================================================

static void peopleMenu(University& uni) {
    while (true) {
        int c = menu::showMenu("People Management", {
            "Add Student", "Remove Student",
            "Add Faculty", "Remove Faculty",
            "List Students", "List Faculty",
            "Search Students"
        });
        if (c == 0) break;
        switch (c) {
            case 1: addStudentUi(uni); break;
            case 2: removeStudentUi(uni); break;
            case 3: addFacultyUi(uni); break;
            case 4: removeFacultyUi(uni); break;
            case 5: listStudents(uni); break;
            case 6: listFaculty(uni); break;
            case 7: searchStudentsUi(uni); break;
        }
    }
}

static void academicsMenu(University& uni) {
    while (true) {
        int c = menu::showMenu("Academic Management", {
            "Add Course", "Remove Course",
            "Add Department",
            "Enroll Student", "Drop Enrollment",
            "Assign Instructor", "Assign HOD",
            "List Courses", "List Departments", "List Enrollments"
        });
        if (c == 0) break;
        switch (c) {
            case 1: addCourseUi(uni); break;
            case 2: removeCourseUi(uni); break;
            case 3: addDepartmentUi(uni); break;
            case 4: enrollStudentUi(uni); break;
            case 5: dropEnrollmentUi(uni); break;
            case 6: assignInstructorUi(uni); break;
            case 7: assignHodUi(uni); break;
            case 8: listCourses(uni); break;
            case 9: listDepartments(uni); break;
            case 10: listEnrollments(uni); break;
        }
    }
}

static void reportsMenu(University& uni) {
    while (true) {
        int c = menu::showMenu("Reports", {
            "System Summary Report",
            "Student Details (all)",
            "Faculty Details (all)",
            "Course Details (all)"
        });
        if (c == 0) break;
        switch (c) {
            case 1: uni.generateReport(std::cout); break;
            case 2: {
                for (const auto& s : uni.getStudents()) s->displayInfo();
                if (uni.getStudentCount() == 0) std::cout << "No students.\n";
                break;
            }
            case 3: {
                for (const auto& f : uni.getFaculty()) f->displayInfo();
                if (uni.getFacultyCount() == 0) std::cout << "No faculty.\n";
                break;
            }
            case 4: {
                for (const auto& c : uni.getCourses()) c->displayInfo();
                if (uni.getCourseCount() == 0) std::cout << "No courses.\n";
                break;
            }
        }
    }
}

static void feesGradesMenu(University& uni) {
    while (true) {
        int c = menu::showMenu("Fees & Grades", {
            "Add Grade Component",
            "Finalize GradeBook",
            "View GradeBook",
            "Mark Attendance",
            "View Attendance",
            "Add Fee Charge",
            "Make Payment",
            "View Fee Statement"
        });
        if (c == 0) break;
        switch (c) {
            case 1: addGradeComponentUi(uni); break;
            case 2: finalizeGradeBookUi(uni); break;
            case 3: viewGradeBookUi(uni); break;
            case 4: markAttendanceUi(uni); break;
            case 5: viewAttendanceUi(uni); break;
            case 6: addFeeChargeUi(uni); break;
            case 7: makePaymentUi(uni); break;
            case 8: viewFeeStatementUi(uni); break;
        }
    }
}

// ============================================================
//  Main
// ============================================================

int main() {
    University uni;

    if (uni.loadFromFile()) {
        std::cout << "Loaded " << uni.getStudentCount() << " students, "
                  << uni.getFacultyCount() << " faculty, "
                  << uni.getCourseCount() << " courses, "
                  << uni.getEnrollmentCount() << " enrollments, "
                  << uni.getDepartmentCount() << " departments, "
                  << uni.getGradeBooks().size() << " gradebooks, "
                  << uni.getAttendances().size() << " attendances, "
                  << uni.getFees().size() << " fee accounts.\n";
    } else {
        std::cout << "No existing data found. Starting fresh.\n";
    }

    while (true) {
        int c = menu::showMenu("UNIVERSITY MANAGEMENT SYSTEM", {
            "People Management",
            "Academic Management",
            "Fees & Grades",
            "Reports"
        });
        if (c == 0) break;
        switch (c) {
            case 1: peopleMenu(uni); break;
            case 2: academicsMenu(uni); break;
            case 3: feesGradesMenu(uni); break;
            case 4: reportsMenu(uni); break;
        }
    }

    if (uni.saveToFile())
        std::cout << "All data saved.\n";
    else
        std::cout << "Warning: data may not have saved correctly.\n";

    menu::header("Goodbye!");
    return 0;
}
