#ifndef ATTENDANCE_H
#define ATTENDANCE_H

#include <string>
#include <vector>
#include <iostream>
#include <iomanip>

enum class AttendanceStatus { Present, Absent, Late, Excused };

struct AttendanceRecord {
    std::string date;           // YYYY-MM-DD
    AttendanceStatus status;
    std::string notes;
};

class Attendance {
private:
    std::string enrollmentId;
    std::vector<AttendanceRecord> records;

    static std::string statusToString(AttendanceStatus s) {
        switch (s) {
            case AttendanceStatus::Present: return "Present";
            case AttendanceStatus::Absent:  return "Absent";
            case AttendanceStatus::Late:    return "Late";
            case AttendanceStatus::Excused: return "Excused";
            default: return "Unknown";
        }
    }

public:
    Attendance() = default;
    explicit Attendance(std::string eid) : enrollmentId(std::move(eid)) {}

    std::string getEnrollmentId() const { return enrollmentId; }
    void setEnrollmentId(const std::string& id) { enrollmentId = id; }

    const std::vector<AttendanceRecord>& getRecords() const { return records; }

    bool addRecord(const AttendanceRecord& record) {
        for (const auto& r : records) {
            if (r.date == record.date) return false;
        }
        records.push_back(record);
        return true;
    }

    bool removeRecord(const std::string& date) {
        for (auto it = records.begin(); it != records.end(); ++it) {
            if (it->date == date) {
                records.erase(it);
                return true;
            }
        }
        return false;
    }

    bool updateStatus(const std::string& date, AttendanceStatus newStatus) {
        for (auto& r : records) {
            if (r.date == date) {
                r.status = newStatus;
                return true;
            }
        }
        return false;
    }

    int getTotalSessions() const { return static_cast<int>(records.size()); }
    int getPresentCount() const {
        int c = 0; for (const auto& r : records) if (r.status == AttendanceStatus::Present) ++c; return c;
    }
    int getAbsentCount() const {
        int c = 0; for (const auto& r : records) if (r.status == AttendanceStatus::Absent) ++c; return c;
    }
    int getLateCount() const {
        int c = 0; for (const auto& r : records) if (r.status == AttendanceStatus::Late) ++c; return c;
    }
    int getExcusedCount() const {
        int c = 0; for (const auto& r : records) if (r.status == AttendanceStatus::Excused) ++c; return c;
    }

    double getAttendancePercentage() const {
        int total = getTotalSessions();
        if (total == 0) return 0.0;
        int effective = getPresentCount() + getLateCount() + getExcusedCount();
        return (static_cast<double>(effective) / total) * 100.0;
    }

    bool isBelowThreshold(double threshold = 75.0) const {
        return getAttendancePercentage() < threshold;
    }

    void displayInfo() const {
        std::cout << "\n=== Attendance for Enrollment: " << enrollmentId << " ===\n";
        if (records.empty()) { std::cout << "No attendance records.\n"; return; }
        std::cout << std::left << std::setw(12) << "Date"
                  << std::setw(12) << "Status" << "Notes\n";
        for (const auto& r : records) {
            std::cout << std::left << std::setw(12) << r.date
                      << std::setw(12) << statusToString(r.status);
            if (!r.notes.empty()) std::cout << r.notes;
            std::cout << "\n";
        }
        std::cout << "-----------------------------------\n";
        std::cout << "Sessions: " << getTotalSessions()
                  << " | Present: " << getPresentCount()
                  << " | Absent: " << getAbsentCount()
                  << " | Late: " << getLateCount()
                  << " | Excused: " << getExcusedCount() << "\n";
        std::cout << "Attendance: " << std::fixed << std::setprecision(1)
                  << getAttendancePercentage() << "%";
        if (isBelowThreshold()) std::cout << " *** BELOW 75% ***";
        std::cout << "\n";
    }
};

#endif