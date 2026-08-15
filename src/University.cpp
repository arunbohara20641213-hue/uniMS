#include "University.h"
#include "Student.h"
#include "Faculty.h"
#include "Course.h"
#include "Enrollment.h"
#include "Department.h"
#include "GradeBook.h"
#include "Attendance.h"
#include "Fees.h"
#include "FileManager.h"
#include "Utils.h"

#include <algorithm>
#include <iostream>
#include <iomanip>
#include <sstream>

// ---- Destructor ----

University::~University() = default;

// ---- Data accessors ----

const std::vector<std::unique_ptr<Student>>& University::getStudents() const { return students_; }
const std::vector<std::unique_ptr<Faculty>>& University::getFaculty() const { return faculties_; }
const std::vector<std::unique_ptr<Course>>& University::getCourses() const { return courses_; }
const std::vector<std::unique_ptr<Enrollment>>& University::getEnrollments() const { return enrollments_; }
const std::vector<std::unique_ptr<Department>>& University::getDepartments() const { return departments_; }
const std::vector<std::unique_ptr<GradeBook>>& University::getGradeBooks() const { return gradeBooks_; }
const std::vector<std::unique_ptr<Attendance>>& University::getAttendances() const { return attendances_; }
const std::vector<std::unique_ptr<Fees>>& University::getFees() const { return fees_; }

// ---- Add operations ----

bool University::addStudent(std::unique_ptr<Student> student) {
    if (!student || findStudent(student->getId())) return false;
    if (auto* dept = findDepartment(student->getDepartment()))
        dept->addStudent(student->getId());
    students_.push_back(std::move(student));
    return true;
}

bool University::addFaculty(std::unique_ptr<Faculty> faculty) {
    if (!faculty || findFaculty(faculty->getId())) return false;
    if (auto* dept = findDepartment(faculty->getDepartment()))
        dept->addFaculty(faculty->getId());
    faculties_.push_back(std::move(faculty));
    return true;
}

bool University::addCourse(std::unique_ptr<Course> course) {
    if (!course || findCourse(course->getCourseCode())) return false;
    if (auto* dept = findDepartment(course->getDepartment()))
        dept->addCourse(course->getCourseCode());
    courses_.push_back(std::move(course));
    return true;
}

bool University::addDepartment(std::unique_ptr<Department> dept) {
    if (!dept || findDepartment(dept->getName())) return false;
    departments_.push_back(std::move(dept));
    return true;
}

bool University::addGradeBook(std::unique_ptr<GradeBook> gb) {
    if (!gb || findGradeBook(gb->getEnrollmentId())) return false;
    gradeBooks_.push_back(std::move(gb));
    return true;
}

bool University::addAttendance(std::unique_ptr<Attendance> att) {
    if (!att || findAttendance(att->getEnrollmentId())) return false;
    attendances_.push_back(std::move(att));
    return true;
}

bool University::addFees(std::unique_ptr<Fees> fee) {
    if (!fee || findFees(fee->getStudentId())) return false;
    fees_.push_back(std::move(fee));
    return true;
}

// ---- Find (mutable) ----

Student* University::findStudent(const std::string& id) {
    for (auto& s : students_)
        if (s->getId() == id) return s.get();
    return nullptr;
}

Faculty* University::findFaculty(const std::string& id) {
    for (auto& f : faculties_)
        if (f->getId() == id) return f.get();
    return nullptr;
}

Course* University::findCourse(const std::string& code) {
    for (auto& c : courses_)
        if (c->getCourseCode() == code) return c.get();
    return nullptr;
}

Department* University::findDepartment(const std::string& name) {
    for (auto& d : departments_)
        if (utils::toUpper(d->getName()) == utils::toUpper(name)) return d.get();
    return nullptr;
}

GradeBook* University::findGradeBook(const std::string& enrollmentId) {
    for (auto& g : gradeBooks_)
        if (g->getEnrollmentId() == enrollmentId) return g.get();
    return nullptr;
}

Attendance* University::findAttendance(const std::string& enrollmentId) {
    for (auto& a : attendances_)
        if (a->getEnrollmentId() == enrollmentId) return a.get();
    return nullptr;
}

Fees* University::findFees(const std::string& studentId) {
    for (auto& f : fees_)
        if (f->getStudentId() == studentId) return f.get();
    return nullptr;
}

// ---- Find (const) ----

const Student* University::findStudent(const std::string& id) const {
    for (const auto& s : students_)
        if (s->getId() == id) return s.get();
    return nullptr;
}

const Faculty* University::findFaculty(const std::string& id) const {
    for (const auto& f : faculties_)
        if (f->getId() == id) return f.get();
    return nullptr;
}

const Course* University::findCourse(const std::string& code) const {
    for (const auto& c : courses_)
        if (c->getCourseCode() == code) return c.get();
    return nullptr;
}

const Department* University::findDepartment(const std::string& name) const {
    for (const auto& d : departments_)
        if (utils::toUpper(d->getName()) == utils::toUpper(name)) return d.get();
    return nullptr;
}

const GradeBook* University::findGradeBook(const std::string& enrollmentId) const {
    for (const auto& g : gradeBooks_)
        if (g->getEnrollmentId() == enrollmentId) return g.get();
    return nullptr;
}

const Attendance* University::findAttendance(const std::string& enrollmentId) const {
    for (const auto& a : attendances_)
        if (a->getEnrollmentId() == enrollmentId) return a.get();
    return nullptr;
}

const Fees* University::findFees(const std::string& studentId) const {
    for (const auto& f : fees_)
        if (f->getStudentId() == studentId) return f.get();
    return nullptr;
}

// ---- Business operations ----

std::string University::enrollStudent(const std::string& studentId,
                                      const std::string& courseCode,
                                      const std::string& date) {
    auto* student = findStudent(studentId);
    if (!student) return "Student not found.";

    auto* course = findCourse(courseCode);
    if (!course) return "Course not found.";

    if (course->isFull()) return "Course is full.";
    if (course->isStudentEnrolled(studentId)) return "Already enrolled.";

    std::string enrollId = "ENR" + std::to_string(enrollments_.size() + 1);
    auto e = std::make_unique<Enrollment>(enrollId, studentId, courseCode, date);
    enrollments_.push_back(std::move(e));
    course->enrollStudent(studentId);
    student->enrollCourse(courseCode);

    return "Enrolled successfully (" + enrollId + ").";
}

bool University::dropEnrollment(const std::string& enrollmentId) {
    for (auto& e : enrollments_) {
        if (e->getEnrollmentId() == enrollmentId) {
            e->setStatus(EnrollmentStatus::Dropped);
            if (auto* course = findCourse(e->getCourseCode()))
                course->dropStudent(e->getStudentId());
            if (auto* student = findStudent(e->getStudentId()))
                student->dropCourse(e->getCourseCode());
            return true;
        }
    }
    return false;
}

bool University::assignInstructor(const std::string& courseCode,
                                  const std::string& facultyId) {
    auto* course = findCourse(courseCode);
    auto* faculty = findFaculty(facultyId);
    if (!course || !faculty) return false;

    course->setInstructorId(facultyId);
    faculty->assignCourse(courseCode);
    return true;
}

bool University::assignHod(const std::string& deptName,
                           const std::string& facultyId) {
    auto* dept = findDepartment(deptName);
    auto* faculty = findFaculty(facultyId);
    if (!dept || !faculty) return false;

    dept->setHodId(facultyId);
    return true;
}

// ---- GradeBook operations ----

std::string University::addGradeComponent(const std::string& enrollmentId,
                                          const std::string& name, double score,
                                          double maxScore, double weight,
                                          const std::string& date,
                                          const std::string& comments) {
    auto* enrollment = const_cast<Enrollment*>(
        [&]() -> const Enrollment* {
            for (const auto& e : enrollments_)
                if (e->getEnrollmentId() == enrollmentId) return e.get();
            return nullptr;
        }()
    );
    if (!enrollment) return "Enrollment not found.";

    auto* gb = findGradeBook(enrollmentId);
    if (!gb) {
        auto newGb = std::make_unique<GradeBook>(enrollmentId);
        if (!newGb) return "Failed to create gradebook.";
        gb = newGb.get();
        gradeBooks_.push_back(std::move(newGb));
    }

    GradeComponent comp;
    comp.name = name;
    comp.maxScore = maxScore;
    comp.weight = weight;
    comp.scoreEarned = score;
    comp.isEntered = true;
    if (!gb->addComponent(comp)) return "Invalid component (check weight 0-1).";
    return "OK";
}

bool University::finalizeGradeBook(const std::string& enrollmentId) {
    auto* gb = findGradeBook(enrollmentId);
    if (!gb) return false;
    return gb->finalize();
}

// ---- Attendance operations ----

bool University::markAttendance(const std::string& enrollmentId,
                                const std::string& date, int status,
                                const std::string& notes) {
    auto* att = findAttendance(enrollmentId);
    if (!att) {
        auto newAtt = std::make_unique<Attendance>(enrollmentId);
        if (!newAtt) return false;
        att = newAtt.get();
        attendances_.push_back(std::move(newAtt));
    }
    AttendanceRecord rec;
    rec.date = date;
    rec.status = static_cast<AttendanceStatus>(status);
    rec.notes = notes;
    return att->addRecord(rec);
}

double University::getAttendancePercentage(const std::string& enrollmentId) const {
    auto* att = findAttendance(enrollmentId);
    if (!att) return -1.0;
    return att->getAttendancePercentage();
}

// ---- Fees operations ----

bool University::addFeeCharge(const std::string& studentId,
                               const std::string& description, double amount,
                               const std::string& dueDate) {
    auto* fee = findFees(studentId);
    if (!fee) {
        auto newFee = std::make_unique<Fees>(studentId);
        if (!newFee) return false;
        fee = newFee.get();
        fees_.push_back(std::move(newFee));
    }
    FeeStructure fs = fee->getFeeStructure();
    if (description == "Tuition") fs.tuitionFee += amount;
    else if (description == "Lab") fs.labFee += amount;
    else if (description == "Library") fs.libraryFee += amount;
    else if (description == "Sports") fs.sportsFee += amount;
    else fs.otherFees += amount;
    fee->setFeeStructure(fs);
    if (!dueDate.empty()) fee->setDueDate(dueDate);
    return true;
}

bool University::makePayment(const std::string& studentId, double amount,
                              const std::string& date, const std::string& method) {
    auto* fee = findFees(studentId);
    if (!fee) return false;

    FeePayment p;
    p.date = date;
    p.amount = amount;
    p.method = method;
    p.receiptNo = "RCP" + std::to_string(fee->getPayments().size() + 1);
    return fee->addPayment(p);
}

double University::getFeeBalance(const std::string& studentId) const {
    auto* fee = findFees(studentId);
    if (!fee) return -1.0;
    return fee->getBalanceDue();
}

// ---- Search ----

std::vector<Student*> University::searchStudents(const std::string& query) {
    std::vector<Student*> results;
    std::string q = utils::toUpper(query);
    for (auto& s : students_) {
        if (utils::toUpper(s->getId()).find(q) != std::string::npos ||
            utils::toUpper(s->getName()).find(q) != std::string::npos ||
            utils::toUpper(s->getRollNumber()).find(q) != std::string::npos ||
            utils::toUpper(s->getDepartment()).find(q) != std::string::npos) {
            results.push_back(s.get());
        }
    }
    return results;
}

std::vector<const Student*> University::searchStudents(const std::string& query) const {
    std::vector<const Student*> results;
    std::string q = utils::toUpper(query);
    for (const auto& s : students_) {
        if (utils::toUpper(s->getId()).find(q) != std::string::npos ||
            utils::toUpper(s->getName()).find(q) != std::string::npos ||
            utils::toUpper(s->getRollNumber()).find(q) != std::string::npos ||
            utils::toUpper(s->getDepartment()).find(q) != std::string::npos) {
            results.push_back(s.get());
        }
    }
    return results;
}

std::vector<Faculty*> University::searchFaculty(const std::string& query) {
    std::vector<Faculty*> results;
    std::string q = utils::toUpper(query);
    for (auto& f : faculties_) {
        if (utils::toUpper(f->getId()).find(q) != std::string::npos ||
            utils::toUpper(f->getName()).find(q) != std::string::npos ||
            utils::toUpper(f->getDepartment()).find(q) != std::string::npos ||
            utils::toUpper(f->getDesignation()).find(q) != std::string::npos) {
            results.push_back(f.get());
        }
    }
    return results;
}

std::vector<const Faculty*> University::searchFaculty(const std::string& query) const {
    std::vector<const Faculty*> results;
    std::string q = utils::toUpper(query);
    for (const auto& f : faculties_) {
        if (utils::toUpper(f->getId()).find(q) != std::string::npos ||
            utils::toUpper(f->getName()).find(q) != std::string::npos ||
            utils::toUpper(f->getDepartment()).find(q) != std::string::npos ||
            utils::toUpper(f->getDesignation()).find(q) != std::string::npos) {
            results.push_back(f.get());
        }
    }
    return results;
}

std::vector<Course*> University::searchCourses(const std::string& query) {
    std::vector<Course*> results;
    std::string q = utils::toUpper(query);
    for (auto& c : courses_) {
        if (utils::toUpper(c->getCourseCode()).find(q) != std::string::npos ||
            utils::toUpper(c->getTitle()).find(q) != std::string::npos ||
            utils::toUpper(c->getDepartment()).find(q) != std::string::npos) {
            results.push_back(c.get());
        }
    }
    return results;
}

std::vector<const Course*> University::searchCourses(const std::string& query) const {
    std::vector<const Course*> results;
    std::string q = utils::toUpper(query);
    for (const auto& c : courses_) {
        if (utils::toUpper(c->getCourseCode()).find(q) != std::string::npos ||
            utils::toUpper(c->getTitle()).find(q) != std::string::npos ||
            utils::toUpper(c->getDepartment()).find(q) != std::string::npos) {
            results.push_back(c.get());
        }
    }
    return results;
}

std::vector<const Enrollment*> University::getEnrollmentsForStudent(
    const std::string& studentId) const {
    std::vector<const Enrollment*> results;
    for (const auto& e : enrollments_) {
        if (e->getStudentId() == studentId)
            results.push_back(e.get());
    }
    return results;
}

std::vector<const Enrollment*> University::getEnrollmentsForCourse(
    const std::string& courseCode) const {
    std::vector<const Enrollment*> results;
    for (const auto& e : enrollments_) {
        if (e->getCourseCode() == courseCode)
            results.push_back(e.get());
    }
    return results;
}

// ---- Remove ----

bool University::removeStudent(const std::string& id) {
    for (size_t i = 0; i < students_.size(); ++i) {
        if (students_[i]->getId() == id) {
            if (auto* dept = findDepartment(students_[i]->getDepartment()))
                dept->removeStudent(id);
            // drop all active enrollments
            for (auto& e : enrollments_) {
                if (e->getStudentId() == id &&
                    e->getStatus() == EnrollmentStatus::Active) {
                    if (auto* course = findCourse(e->getCourseCode()))
                        course->dropStudent(id);
                    e->setStatus(EnrollmentStatus::Dropped);
                }
            }
            students_.erase(students_.begin() + static_cast<long>(i));
            return true;
        }
    }
    return false;
}

bool University::removeFaculty(const std::string& id) {
    for (size_t i = 0; i < faculties_.size(); ++i) {
        if (faculties_[i]->getId() == id) {
            if (auto* dept = findDepartment(faculties_[i]->getDepartment()))
                dept->removeFaculty(id);
            // unassign from courses
            for (auto& c : courses_) {
                if (c->getInstructorId() == id) {
                    c->setInstructorId("");
                }
            }
            faculties_.erase(faculties_.begin() + static_cast<long>(i));
            return true;
        }
    }
    return false;
}

bool University::removeCourse(const std::string& code) {
    for (size_t i = 0; i < courses_.size(); ++i) {
        if (courses_[i]->getCourseCode() == code) {
            if (auto* dept = findDepartment(courses_[i]->getDepartment()))
                dept->removeCourse(code);
            // drop all active enrollments
            for (auto& e : enrollments_) {
                if (e->getCourseCode() == code &&
                    e->getStatus() == EnrollmentStatus::Active) {
                    if (auto* student = findStudent(e->getStudentId()))
                        student->dropCourse(code);
                    e->setStatus(EnrollmentStatus::Dropped);
                }
            }
            courses_.erase(courses_.begin() + static_cast<long>(i));
            return true;
        }
    }
    return false;
}

// ---- Persistence ----

bool University::saveToFile(const std::string& dir) const {
    bool ok = true;
    ok = fs::saveStudents(dir + "/students.csv", students_) && ok;
    ok = fs::saveFaculty(dir + "/faculty.csv", faculties_) && ok;
    ok = fs::saveCourses(dir + "/courses.csv", courses_) && ok;
    ok = fs::saveEnrollments(dir + "/enrollments.csv", enrollments_) && ok;
    ok = fs::saveDepartments(dir + "/departments.csv", departments_) && ok;
    ok = fs::saveGradeBooks(dir + "/gradebooks.csv", gradeBooks_) && ok;
    ok = fs::saveAttendances(dir + "/attendances.csv", attendances_) && ok;
    ok = fs::saveFees(dir + "/fees.csv", fees_) && ok;
    return ok;
}

bool University::loadFromFile(const std::string& dir) {
    students_.clear();
    faculties_.clear();
    courses_.clear();
    enrollments_.clear();
    departments_.clear();
    gradeBooks_.clear();
    attendances_.clear();
    fees_.clear();

    bool ok = true;
    ok = fs::loadStudents(dir + "/students.csv", students_) && ok;
    ok = fs::loadFaculty(dir + "/faculty.csv", faculties_) && ok;
    ok = fs::loadCourses(dir + "/courses.csv", courses_) && ok;
    ok = fs::loadEnrollments(dir + "/enrollments.csv", enrollments_) && ok;
    ok = fs::loadDepartments(dir + "/departments.csv", departments_) && ok;
    ok = fs::loadGradeBooks(dir + "/gradebooks.csv", gradeBooks_) && ok;
    ok = fs::loadAttendances(dir + "/attendances.csv", attendances_) && ok;
    ok = fs::loadFees(dir + "/fees.csv", fees_) && ok;
    return ok;
}

// ---- Stats ----

size_t University::getStudentCount() const { return students_.size(); }
size_t University::getFacultyCount() const { return faculties_.size(); }
size_t University::getCourseCount() const { return courses_.size(); }
size_t University::getEnrollmentCount() const { return enrollments_.size(); }
size_t University::getDepartmentCount() const { return departments_.size(); }

void University::generateReport(std::ostream& os) const {
    os << "\n" << utils::repeatChar('=', 50) << "\n";
    os << "     UNIVERSITY SYSTEM REPORT\n";
    os << utils::repeatChar('=', 50) << "\n";
    os << " Students:     " << students_.size() << "\n";
    os << " Faculty:      " << faculties_.size() << "\n";
    os << " Courses:      " << courses_.size() << "\n";
    os << " Enrollments:  " << enrollments_.size() << "\n";
    os << " Departments:  " << departments_.size() << "\n";
    os << utils::repeatChar('=', 50) << "\n";

    for (const auto& d : departments_) {
        os << "\nDept: " << d->getName()
           << " | Students: " << d->getStudentIds().size()
           << " | Faculty: " << d->getFacultyIds().size()
           << " | Courses: " << d->getCourses().size() << "\n";
    }
}
