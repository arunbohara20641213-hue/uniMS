#ifndef UNIVERSITY_H
#define UNIVERSITY_H

#include <memory>
#include <vector>
#include <string>
#include <optional>

class Student;
class Faculty;
class Course;
class Enrollment;
class Department;
class GradeBook;
class Attendance;
class Fees;

class University {
public:
    University() = default;
    ~University();

    // ---- Data accessors ----
    const std::vector<std::unique_ptr<Student>>& getStudents() const;
    const std::vector<std::unique_ptr<Faculty>>& getFaculty() const;
    const std::vector<std::unique_ptr<Course>>& getCourses() const;
    const std::vector<std::unique_ptr<Enrollment>>& getEnrollments() const;
    const std::vector<std::unique_ptr<Department>>& getDepartments() const;
    const std::vector<std::unique_ptr<GradeBook>>& getGradeBooks() const;
    const std::vector<std::unique_ptr<Attendance>>& getAttendances() const;
    const std::vector<std::unique_ptr<Fees>>& getFees() const;

    // ---- Add operations ----
    bool addStudent(std::unique_ptr<Student> student);
    bool addFaculty(std::unique_ptr<Faculty> faculty);
    bool addCourse(std::unique_ptr<Course> course);
    bool addDepartment(std::unique_ptr<Department> dept);
    bool addGradeBook(std::unique_ptr<GradeBook> gb);
    bool addAttendance(std::unique_ptr<Attendance> att);
    bool addFees(std::unique_ptr<Fees> fee);

    // ---- Find (mutable) ----
    Student* findStudent(const std::string& id);
    Faculty* findFaculty(const std::string& id);
    Course* findCourse(const std::string& code);
    Department* findDepartment(const std::string& name);
    GradeBook* findGradeBook(const std::string& enrollmentId);
    Attendance* findAttendance(const std::string& enrollmentId);
    Fees* findFees(const std::string& studentId);

    // ---- Find (const) ----
    const Student* findStudent(const std::string& id) const;
    const Faculty* findFaculty(const std::string& id) const;
    const Course* findCourse(const std::string& code) const;
    const Department* findDepartment(const std::string& name) const;
    const GradeBook* findGradeBook(const std::string& enrollmentId) const;
    const Attendance* findAttendance(const std::string& enrollmentId) const;
    const Fees* findFees(const std::string& studentId) const;

    // ---- Business operations ----
    std::string enrollStudent(const std::string& studentId,
                              const std::string& courseCode,
                              const std::string& date);
    bool dropEnrollment(const std::string& enrollmentId);
    bool assignInstructor(const std::string& courseCode,
                          const std::string& facultyId);
    bool assignHod(const std::string& deptName,
                   const std::string& facultyId);

    // ---- GradeBook operations ----
    std::string addGradeComponent(const std::string& enrollmentId,
                                  const std::string& name, double score,
                                  double maxScore, double weight,
                                  const std::string& date = "",
                                  const std::string& comments = "");
    bool finalizeGradeBook(const std::string& enrollmentId);

    // ---- Attendance operations ----
    bool markAttendance(const std::string& enrollmentId,
                        const std::string& date, int status, // 0=Present,1=Absent,2=Late,3=Excused
                        const std::string& notes = "");
    double getAttendancePercentage(const std::string& enrollmentId) const;

    // ---- Fees operations ----
    bool addFeeCharge(const std::string& studentId,
                      const std::string& description, double amount,
                      const std::string& dueDate);
    bool makePayment(const std::string& studentId, double amount,
                     const std::string& date, const std::string& method);
    double getFeeBalance(const std::string& studentId) const;

    // ---- Search ----
    std::vector<Student*> searchStudents(const std::string& query);
    std::vector<const Student*> searchStudents(const std::string& query) const;
    std::vector<Faculty*> searchFaculty(const std::string& query);
    std::vector<const Faculty*> searchFaculty(const std::string& query) const;
    std::vector<Course*> searchCourses(const std::string& query);
    std::vector<const Course*> searchCourses(const std::string& query) const;
    std::vector<const Enrollment*> getEnrollmentsForStudent(
        const std::string& studentId) const;
    std::vector<const Enrollment*> getEnrollmentsForCourse(
        const std::string& courseCode) const;

    // ---- Remove ----
    bool removeStudent(const std::string& id);
    bool removeFaculty(const std::string& id);
    bool removeCourse(const std::string& code);

    // ---- Persistence ----
    bool saveToFile(const std::string& dir = "data") const;
    bool loadFromFile(const std::string& dir = "data");

    // ---- Stats ----
    size_t getStudentCount() const;
    size_t getFacultyCount() const;
    size_t getCourseCount() const;
    size_t getEnrollmentCount() const;
    size_t getDepartmentCount() const;
    void generateReport(std::ostream& os) const;

private:
    std::vector<std::unique_ptr<Student>> students_;
    std::vector<std::unique_ptr<Faculty>> faculties_;
    std::vector<std::unique_ptr<Course>> courses_;
    std::vector<std::unique_ptr<Enrollment>> enrollments_;
    std::vector<std::unique_ptr<Department>> departments_;
    std::vector<std::unique_ptr<GradeBook>> gradeBooks_;
    std::vector<std::unique_ptr<Attendance>> attendances_;
    std::vector<std::unique_ptr<Fees>> fees_;
};

#endif
