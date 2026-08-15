cmake_minimum_required(VERSION 3.14)
project(UniversityMS VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Optional: use folders in IDE
set_property(GLOBAL PROPERTY USE_FOLDERS ON)

file(GLOB HEADERS "${CMAKE_SOURCE_DIR}/include/*.h")
file(GLOB SOURCES "${CMAKE_SOURCE_DIR}/src/*.cpp")

add_executable(${PROJECT_NAME} ${SOURCES} ${HEADERS})
target_include_directories(${PROJECT_NAME} PRIVATE "${CMAKE_SOURCE_DIR}/include")
