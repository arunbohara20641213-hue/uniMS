#include "Course.h"
#include <cassert>

int main() {
    Course course("CS101", "Programming", 3, "Computer Science", 2);

    assert(course.enrollStudent("S001"));
    assert(course.enrollStudent("S002"));
    assert(!course.enrollStudent("S003"));
    assert(!course.enrollStudent("S001"));
    assert(course.isStudentEnrolled("S002"));
    assert(course.dropStudent("S002"));
    assert(course.enrollStudent("S003"));
    assert(course.getEnrolledCount() == 2);

    return 0;
}
