#ifndef FILE_MANAGER_H
#define FILE_MANAGER_H

#include <string>
#include <vector>
#include <memory>

class Student;
class Faculty;
class Course;
class Enrollment;
class Department;
class GradeBook;
class Attendance;
class Fees;

namespace fs {

    std::string escapeCsv(const std::string& field);
    std::vector<std::string> parseCsvLine(const std::string& line);

    bool saveStudents(const std::string& path,
                      const std::vector<std::unique_ptr<Student>>& students);
    bool loadStudents(const std::string& path,
                      std::vector<std::unique_ptr<Student>>& students);

    bool saveFaculty(const std::string& path,
                     const std::vector<std::unique_ptr<Faculty>>& faculty);
    bool loadFaculty(const std::string& path,
                     std::vector<std::unique_ptr<Faculty>>& faculty);

    bool saveCourses(const std::string& path,
                     const std::vector<std::unique_ptr<Course>>& courses);
    bool loadCourses(const std::string& path,
                     std::vector<std::unique_ptr<Course>>& courses);

    bool saveEnrollments(const std::string& path,
                         const std::vector<std::unique_ptr<Enrollment>>& enrollments);
    bool loadEnrollments(const std::string& path,
                         std::vector<std::unique_ptr<Enrollment>>& enrollments);

    bool saveDepartments(const std::string& path,
                         const std::vector<std::unique_ptr<Department>>& departments);
    bool loadDepartments(const std::string& path,
                         std::vector<std::unique_ptr<Department>>& departments);

    bool saveGradeBooks(const std::string& path,
                        const std::vector<std::unique_ptr<GradeBook>>& gradeBooks);
    bool loadGradeBooks(const std::string& path,
                        std::vector<std::unique_ptr<GradeBook>>& gradeBooks);

    bool saveAttendances(const std::string& path,
                         const std::vector<std::unique_ptr<Attendance>>& attendances);
    bool loadAttendances(const std::string& path,
                         std::vector<std::unique_ptr<Attendance>>& attendances);

    bool saveFees(const std::string& path,
                  const std::vector<std::unique_ptr<Fees>>& fees);
    bool loadFees(const std::string& path,
                  std::vector<std::unique_ptr<Fees>>& fees);

}

#endif
