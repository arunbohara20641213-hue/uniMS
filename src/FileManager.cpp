#include "FileManager.h"
#include "Student.h"
#include "Faculty.h"
#include "Course.h"
#include "Enrollment.h"
#include "Department.h"
#include "GradeBook.h"
#include "Attendance.h"
#include "Fees.h"
#include "Utils.h"

#include <fstream>
#include <sstream>
#include <iostream>

namespace fs {

// ---- CSV helpers ----

std::string escapeCsv(const std::string& field) {
    if (field.find(',') == std::string::npos &&
        field.find('"') == std::string::npos &&
        field.find('\n') == std::string::npos) {
        return field;
    }
    std::string escaped = "\"";
    for (char c : field) {
        if (c == '"') escaped += "\"\"";
        else escaped += c;
    }
    escaped += '"';
    return escaped;
}

std::vector<std::string> parseCsvLine(const std::string& line) {
    std::vector<std::string> fields;
    std::string current;
    bool inQuotes = false;

    for (size_t i = 0; i < line.size(); ++i) {
        char c = line[i];
        if (c == '"' && !inQuotes) {
            inQuotes = true;
        } else if (c == '"' && inQuotes) {
            if (i + 1 < line.size() && line[i + 1] == '"') {
                current += '"';
                ++i;
            } else {
                inQuotes = false;
            }
        } else if (c == ',' && !inQuotes) {
            fields.push_back(current);
            current.clear();
        } else {
            current += c;
        }
    }
    fields.push_back(current);
    return fields;
}

// ---- Students ----

bool saveStudents(const std::string& path,
                  const std::vector<std::unique_ptr<Student>>& students) {
    std::ofstream file(path);
    if (!file) return false;

    file << "id,name,phone,email,address,dob,rollNumber,department,semester,cgpa,enrolledCourses\n";
    for (const auto& s : students) {
        file << escapeCsv(s->getId()) << ","
             << escapeCsv(s->getName()) << ","
             << escapeCsv(s->getPhone()) << ","
             << escapeCsv(s->getEmail()) << ","
             << escapeCsv(s->getAddress()) << ","
             << escapeCsv(s->getDateOfBirth()) << ","
             << escapeCsv(s->getRollNumber()) << ","
             << escapeCsv(s->getDepartment()) << ","
             << s->getSemester() << ","
             << s->getCgpa() << ","
             << escapeCsv(utils::join(s->getEnrolledCourses(), ';')) << "\n";
    }
    return true;
}

bool loadStudents(const std::string& path,
                  std::vector<std::unique_ptr<Student>>& students) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header); // skip header

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 11) continue;

        auto student = std::make_unique<Student>(
            fields[0], fields[1], fields[2], fields[3], fields[4], fields[5],
            fields[6], fields[7], std::stoi(fields[8]));
        student->setCgpa(std::stod(fields[9]));

        // restore enrolled courses
        if (!fields[10].empty()) {
            auto codes = utils::split(fields[10], ';');
            for (const auto& code : codes)
                student->enrollCourse(code);
        }

        students.push_back(std::move(student));
    }
    return true;
}

// ---- Faculty ----

bool saveFaculty(const std::string& path,
                 const std::vector<std::unique_ptr<Faculty>>& faculty) {
    std::ofstream file(path);
    if (!file) return false;

    file << "id,name,phone,email,address,dob,employeeId,department,designation,salary,courses\n";
    for (const auto& f : faculty) {
        file << escapeCsv(f->getId()) << ","
             << escapeCsv(f->getName()) << ","
             << escapeCsv(f->getPhone()) << ","
             << escapeCsv(f->getEmail()) << ","
             << escapeCsv(f->getAddress()) << ","
             << escapeCsv(f->getDateOfBirth()) << ","
             << escapeCsv(f->getEmployeeId()) << ","
             << escapeCsv(f->getDepartment()) << ","
             << escapeCsv(f->getDesignation()) << ","
             << f->getSalary() << ","
             << escapeCsv(utils::join(f->getCoursesTaught(), ';')) << "\n";
    }
    return true;
}

bool loadFaculty(const std::string& path,
                 std::vector<std::unique_ptr<Faculty>>& faculty) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 11) continue;

        auto f = std::make_unique<Faculty>(
            fields[0], fields[1], fields[2], fields[3], fields[4], fields[5],
            fields[6], fields[7], fields[8], std::stod(fields[9]));

        if (!fields[10].empty()) {
            auto codes = utils::split(fields[10], ';');
            for (const auto& code : codes)
                f->assignCourse(code);
        }

        faculty.push_back(std::move(f));
    }
    return true;
}

// ---- Courses ----

bool saveCourses(const std::string& path,
                 const std::vector<std::unique_ptr<Course>>& courses) {
    std::ofstream file(path);
    if (!file) return false;

    file << "courseCode,title,credits,department,instructorId,maxCapacity,enrolledStudents\n";
    for (const auto& c : courses) {
        file << escapeCsv(c->getCourseCode()) << ","
             << escapeCsv(c->getTitle()) << ","
             << c->getCredits() << ","
             << escapeCsv(c->getDepartment()) << ","
             << escapeCsv(c->getInstructorId()) << ","
             << c->getMaxCapacity() << ","
             << escapeCsv(utils::join(c->getEnrolledStudents(), ';')) << "\n";
    }
    return true;
}

bool loadCourses(const std::string& path,
                 std::vector<std::unique_ptr<Course>>& courses) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 7) continue;

        auto c = std::make_unique<Course>(
            fields[0], fields[1], std::stoi(fields[2]),
            fields[3], std::stoi(fields[5]));
        c->setInstructorId(fields[4]);

        if (!fields[6].empty()) {
            auto ids = utils::split(fields[6], ';');
            for (const auto& sid : ids)
                c->enrollStudent(sid);
        }

        courses.push_back(std::move(c));
    }
    return true;
}

// ---- Enrollments ----

bool saveEnrollments(const std::string& path,
                     const std::vector<std::unique_ptr<Enrollment>>& enrollments) {
    std::ofstream file(path);
    if (!file) return false;

    file << "enrollmentId,studentId,courseCode,enrollmentDate,grade,status\n";
    for (const auto& e : enrollments) {
        file << escapeCsv(e->getEnrollmentId()) << ","
             << escapeCsv(e->getStudentId()) << ","
             << escapeCsv(e->getCourseCode()) << ","
             << escapeCsv(e->getEnrollmentDate()) << ","
             << escapeCsv(e->getGrade()) << ","
             << e->getStatusString() << "\n";
    }
    return true;
}

bool loadEnrollments(const std::string& path,
                     std::vector<std::unique_ptr<Enrollment>>& enrollments) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 6) continue;

        auto e = std::make_unique<Enrollment>(
            fields[0], fields[1], fields[2], fields[3]);
        e->setGrade(fields[4]);

        if (fields[5] == "Dropped")
            e->setStatus(EnrollmentStatus::Dropped);
        else if (fields[5] == "Completed")
            e->setStatus(EnrollmentStatus::Completed);

        enrollments.push_back(std::move(e));
    }
    return true;
}

// ---- Departments ----

bool saveDepartments(const std::string& path,
                     const std::vector<std::unique_ptr<Department>>& departments) {
    std::ofstream file(path);
    if (!file) return false;

    file << "name,hodId,courses,faculty,students\n";
    for (const auto& d : departments) {
        file << escapeCsv(d->getName()) << ","
             << escapeCsv(d->getHodId()) << ","
             << escapeCsv(utils::join(d->getCourses(), ';')) << ","
             << escapeCsv(utils::join(d->getFacultyIds(), ';')) << ","
             << escapeCsv(utils::join(d->getStudentIds(), ';')) << "\n";
    }
    return true;
}

bool loadDepartments(const std::string& path,
                     std::vector<std::unique_ptr<Department>>& departments) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 5) continue;

        auto d = std::make_unique<Department>(fields[0], fields[1]);

        if (!fields[2].empty())
            for (auto& c : utils::split(fields[2], ';')) d->addCourse(c);
        if (!fields[3].empty())
            for (auto& f : utils::split(fields[3], ';')) d->addFaculty(f);
        if (!fields[4].empty())
            for (auto& s : utils::split(fields[4], ';')) d->addStudent(s);

        departments.push_back(std::move(d));
    }
    return true;
}

// ---- GradeBooks ----

bool saveGradeBooks(const std::string& path,
                    const std::vector<std::unique_ptr<GradeBook>>& gradeBooks) {
    std::ofstream file(path);
    if (!file) return false;

    file << "enrollmentId,components,finalized,letterGrade,gpaPoints,percentage\n";
    for (const auto& g : gradeBooks) {
        // Serialize components as: name|maxScore|weight|score|isEntered;name|maxScore|weight|score|isEntered
        std::string compsStr;
        for (const auto& c : g->getComponents()) {
            if (!compsStr.empty()) compsStr += ";";
            compsStr += c.name + "|" + std::to_string(c.maxScore) + "|"
                      + std::to_string(c.weight) + "|" + std::to_string(c.scoreEarned) + "|"
                      + (c.isEntered ? "1" : "0");
        }

        std::string letter, finalizedStr;
        double gpa = 0.0, pct = 0.0;
        if (g->isFinalized()) {
            finalizedStr = "1";
            letter = g->getFinalGrade().letterGrade;
            gpa = g->getFinalGrade().gpaPoints;
            pct = g->getFinalGrade().percentage;
        } else {
            finalizedStr = "0";
        }

        file << escapeCsv(g->getEnrollmentId()) << ","
             << escapeCsv(compsStr) << ","
             << finalizedStr << ","
             << escapeCsv(letter) << ","
             << gpa << ","
             << pct << "\n";
    }
    return true;
}

bool loadGradeBooks(const std::string& path,
                    std::vector<std::unique_ptr<GradeBook>>& gradeBooks) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 6) continue;

        auto g = std::make_unique<GradeBook>(fields[0]);

        // Parse components
        if (!fields[1].empty()) {
            auto compStrs = utils::split(fields[1], ';');
            for (const auto& cs : compStrs) {
                auto parts = utils::split(cs, '|');
                if (parts.size() < 5) continue;
                GradeComponent comp;
                comp.name = parts[0];
                comp.maxScore = std::stod(parts[1]);
                comp.weight = std::stod(parts[2]);
                comp.scoreEarned = std::stod(parts[3]);
                comp.isEntered = (parts[4] == "1");
                g->addComponent(comp);
            }
        }

        gradeBooks.push_back(std::move(g));
    }
    return true;
}

// ---- Attendances ----

bool saveAttendances(const std::string& path,
                     const std::vector<std::unique_ptr<Attendance>>& attendances) {
    std::ofstream file(path);
    if (!file) return false;

    file << "enrollmentId,records\n";
    for (const auto& a : attendances) {
        // Serialize records as: date|statusInt|notes;date|statusInt|notes
        std::string recsStr;
        for (const auto& r : a->getRecords()) {
            if (!recsStr.empty()) recsStr += ";";
            recsStr += r.date + "|" + std::to_string(static_cast<int>(r.status)) + "|" + escapeCsv(r.notes);
        }

        file << escapeCsv(a->getEnrollmentId()) << ","
             << escapeCsv(recsStr) << "\n";
    }
    return true;
}

bool loadAttendances(const std::string& path,
                     std::vector<std::unique_ptr<Attendance>>& attendances) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 2) continue;

        auto a = std::make_unique<Attendance>(fields[0]);

        if (!fields[1].empty()) {
            auto recStrs = utils::split(fields[1], ';');
            for (const auto& rs : recStrs) {
                auto parts = utils::split(rs, '|');
                if (parts.size() < 3) continue;
                AttendanceRecord rec;
                rec.date = parts[0];
                rec.status = static_cast<AttendanceStatus>(std::stoi(parts[1]));
                rec.notes = parts[2];
                a->addRecord(rec);
            }
        }

        attendances.push_back(std::move(a));
    }
    return true;
}

// ---- Fees ----

bool saveFees(const std::string& path,
              const std::vector<std::unique_ptr<Fees>>& fees) {
    std::ofstream file(path);
    if (!file) return false;

    file << "studentId,tuitionFee,labFee,libraryFee,sportsFee,otherFees,dueDate,payments\n";
    for (const auto& f : fees) {
        auto& fs = f->getFeeStructure();
        // Serialize payments as: date|amount|method|receiptNo|notes;...
        std::string payStr;
        for (const auto& p : f->getPayments()) {
            if (!payStr.empty()) payStr += ";";
            payStr += p.date + "|" + std::to_string(p.amount) + "|"
                    + escapeCsv(p.method) + "|" + escapeCsv(p.receiptNo) + "|"
                    + escapeCsv(p.notes);
        }

        file << escapeCsv(f->getStudentId()) << ","
             << fs.tuitionFee << ","
             << fs.labFee << ","
             << fs.libraryFee << ","
             << fs.sportsFee << ","
             << fs.otherFees << ","
             << escapeCsv(f->getDueDate()) << ","
             << escapeCsv(payStr) << "\n";
    }
    return true;
}

bool loadFees(const std::string& path,
              std::vector<std::unique_ptr<Fees>>& fees) {
    std::ifstream file(path);
    if (!file) return false;

    std::string header;
    std::getline(file, header);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseCsvLine(line);
        if (fields.size() < 8) continue;

        auto f = std::make_unique<Fees>(fields[0]);

        FeeStructure fs;
        fs.tuitionFee = std::stod(fields[1]);
        fs.labFee = std::stod(fields[2]);
        fs.libraryFee = std::stod(fields[3]);
        fs.sportsFee = std::stod(fields[4]);
        fs.otherFees = std::stod(fields[5]);
        f->setFeeStructure(fs);
        f->setDueDate(fields[6]);

        if (!fields[7].empty()) {
            auto payStrs = utils::split(fields[7], ';');
            for (const auto& ps : payStrs) {
                auto parts = utils::split(ps, '|');
                if (parts.size() < 5) continue;
                FeePayment p;
                p.date = parts[0];
                p.amount = std::stod(parts[1]);
                p.method = parts[2];
                p.receiptNo = parts[3];
                p.notes = parts[4];
                f->addPayment(p);
            }
        }

        fees.push_back(std::move(f));
    }
    return true;
}

}
