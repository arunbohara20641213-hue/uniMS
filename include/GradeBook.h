#ifndef GRADEBOOK_H
#define GRADEBOOK_H

#include <string>
#include <vector>
#include <map>
#include <iostream>
#include <iomanip>

struct GradeComponent {
    std::string name;       // e.g., "Midterm", "Assignment 1"
    double maxScore;        // e.g., 100
    double weight;          // percentage weight, e.g., 0.30 for 30%
    double scoreEarned;     // actual score
    bool isEntered = false;
};

struct FinalGrade {
    std::string letterGrade;    // A+, A, B+, etc.
    double gpaPoints;           // 4.0, 3.7, 3.3, etc.
    double percentage;          // 0-100
};

class GradeBook {
private:
    std::string enrollmentId;
    std::vector<GradeComponent> components;
    FinalGrade finalGrade;
    bool finalized = false;

    static std::pair<std::string, double> calculateLetterAndGPA(double percentage) {
        if (percentage >= 97) return {"A+", 4.0};
        if (percentage >= 93) return {"A", 4.0};
        if (percentage >= 90) return {"A-", 3.7};
        if (percentage >= 87) return {"B+", 3.3};
        if (percentage >= 83) return {"B", 3.0};
        if (percentage >= 80) return {"B-", 2.7};
        if (percentage >= 77) return {"C+", 2.3};
        if (percentage >= 73) return {"C", 2.0};
        if (percentage >= 70) return {"C-", 1.7};
        if (percentage >= 67) return {"D+", 1.3};
        if (percentage >= 63) return {"D", 1.0};
        if (percentage >= 60) return {"D-", 0.7};
        return {"F", 0.0};
    }

public:
    GradeBook() = default;
    explicit GradeBook(std::string eid) : enrollmentId(std::move(eid)) {}

    std::string getEnrollmentId() const { return enrollmentId; }
    void setEnrollmentId(const std::string& id) { enrollmentId = id; }

    const std::vector<GradeComponent>& getComponents() const { return components; }

    // Add a graded component
    bool addComponent(const GradeComponent& comp) {
        if (comp.weight < 0 || comp.weight > 1) return false;
        components.push_back(comp);
        return true;
    }

    // Enter score for a component by name
    bool enterScore(const std::string& name, double score) {
        for (auto& c : components) {
            if (c.name == name) {
                if (score < 0 || score > c.maxScore) return false;
                c.scoreEarned = score;
                c.isEntered = true;
                return true;
            }
        }
        return false;
    }

    // Calculate current percentage (only for entered components)
    double calculateCurrentPercentage() const {
        double earnedWeight = 0, totalWeight = 0;
        for (const auto& c : components) {
            if (c.isEntered) {
                earnedWeight += (c.scoreEarned / c.maxScore) * c.weight;
                totalWeight += c.weight;
            }
        }
        if (totalWeight == 0) return 0.0;
        return (earnedWeight / totalWeight) * 100.0;
    }

    // Calculate final percentage (all components must be entered)
    double calculateFinalPercentage() const {
        double earnedWeight = 0, totalWeight = 0;
        for (const auto& c : components) {
            totalWeight += c.weight;
            if (!c.isEntered) return -1;  // not ready
            earnedWeight += (c.scoreEarned / c.maxScore) * c.weight;
        }
        if (totalWeight == 0) return 0.0;
        return (earnedWeight / totalWeight) * 100.0;
    }

    // Finalize grade
    bool finalize() {
        double pct = calculateFinalPercentage();
        if (pct < 0) return false;
        auto [letter, gpa] = calculateLetterAndGPA(pct);
        finalGrade = {letter, gpa, pct};
        finalized = true;
        return true;
    }

    const FinalGrade& getFinalGrade() const { return finalGrade; }
    bool isFinalized() const { return finalized; }

    void displayInfo() const {
        std::cout << "\n=== Gradebook for Enrollment: " << enrollmentId << " ===\n";
        if (components.empty()) {
            std::cout << "No grade components defined.\n";
            return;
        }

        std::cout << std::left << std::setw(20) << "Component"
                  << std::setw(10) << "Max"
                  << std::setw(10) << "Weight"
                  << std::setw(12) << "Score"
                  << "Status\n";
        for (const auto& c : components) {
            std::cout << std::left << std::setw(20) << c.name
                      << std::setw(10) << c.maxScore
                      << std::setw(10) << (c.weight * 100) << "%"
                      << std::setw(12) << (c.isEntered ? std::to_string(c.scoreEarned) : "N/A")
                      << (c.isEntered ? "Entered" : "Pending") << "\n";
        }

        std::cout << "----------------------------------------\n";
        double current = calculateCurrentPercentage();
        std::cout << "Current Grade: " << std::fixed << std::setprecision(1) << current << "%\n";

        if (finalized) {
            std::cout << "FINAL GRADE: " << finalGrade.letterGrade
                      << " (" << finalGrade.percentage << "%)"
                      << " | GPA: " << finalGrade.gpaPoints << "\n";
        } else {
            double finalPct = calculateFinalPercentage();
            if (finalPct >= 0) {
                std::cout << "Projected Final: " << std::fixed << std::setprecision(1) << finalPct << "%\n";
            } else {
                std::cout << "Final grade not ready (some components pending)\n";
            }
        }
    }
};

#endif