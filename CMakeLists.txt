cmake_minimum_required(VERSION 3.14)
project(UniversityMS VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# Optional: use folders in IDE
set_property(GLOBAL PROPERTY USE_FOLDERS ON)

set(HEADERS
    include/Attendance.h
    include/Course.h
    include/Department.h
    include/Enrollment.h
    include/Faculty.h
    include/Fees.h
    include/FileManager.h
    include/GradeBook.h
    include/MenuHelper.h
    include/Person.h
    include/Student.h
    include/University.h
    include/Utils.h
)

set(SOURCES
    src/Attendance.cpp
    src/Course.cpp
    src/Department.cpp
    src/Enrollment.cpp
    src/Faculty.cpp
    src/Fees.cpp
    src/FileManager.cpp
    src/GradeBook.cpp
    src/MenuHelper.cpp
    src/Person.cpp
    src/Student.cpp
    src/University.cpp
    src/Utils.cpp
    src/main.cpp
)

add_executable(${PROJECT_NAME} ${SOURCES} ${HEADERS})
target_include_directories(${PROJECT_NAME} PRIVATE "${CMAKE_SOURCE_DIR}/include")

enable_testing()

add_executable(CourseTests tests/CourseTests.cpp src/Course.cpp)
target_include_directories(CourseTests PRIVATE "${CMAKE_SOURCE_DIR}/include")
add_test(NAME CourseTests COMMAND CourseTests)
