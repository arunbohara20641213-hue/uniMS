#ifndef FEES_H
#define FEES_H

#include <string>
#include <vector>
#include <iostream>
#include <iomanip>

struct FeePayment {
    std::string date;      // YYYY-MM-DD
    double amount;
    std::string method;    // Cash, Card, Bank Transfer, etc.
    std::string receiptNo;
    std::string notes;
};

struct FeeStructure {
    std::string studentId;
    double tuitionFee;
    double labFee;
    double libraryFee;
    double sportsFee;
    double otherFees;
    double total() const {
        return tuitionFee + labFee + libraryFee + sportsFee + otherFees;
    }
};

class Fees {
private:
    std::string studentId;
    FeeStructure structure;
    std::vector<FeePayment> payments;
    std::string dueDate;  // YYYY-MM-DD

public:
    Fees() = default;
    explicit Fees(std::string sid) : studentId(std::move(sid)) {}

    std::string getStudentId() const { return studentId; }
    void setStudentId(const std::string& id) { studentId = id; }

    // Fee structure
    void setFeeStructure(const FeeStructure& fs) { structure = fs; }
    const FeeStructure& getFeeStructure() const { return structure; }
    
    void setTuition(double v) { structure.tuitionFee = v; }
    void setLabFee(double v) { structure.labFee = v; }
    void setLibraryFee(double v) { structure.libraryFee = v; }
    void setSportsFee(double v) { structure.sportsFee = v; }
    void setOtherFees(double v) { structure.otherFees = v; }
    void setDueDate(const std::string& d) { dueDate = d; }
    std::string getDueDate() const { return dueDate; }

    // Payments
    const std::vector<FeePayment>& getPayments() const { return payments; }

    bool addPayment(const FeePayment& p) {
        payments.push_back(p);
        return true;
    }

    double getTotalPaid() const {
        double sum = 0;
        for (const auto& p : payments) sum += p.amount;
        return sum;
    }

    double getBalanceDue() const {
        return structure.total() - getTotalPaid();
    }

    bool isFullyPaid() const {
        return getBalanceDue() <= 0.001;  // small epsilon
    }

    bool isOverdue(const std::string& today) const {
        // simple string comparison works for YYYY-MM-DD
        return !isFullyPaid() && !dueDate.empty() && today > dueDate;
    }

    void displayInfo() const {
        std::cout << "\n=== Fee Statement for Student: " << studentId << " ===\n";
        std::cout << "Due Date: " << (dueDate.empty() ? "Not set" : dueDate) << "\n";
        std::cout << "-----------------------------------\n";
        std::cout << std::left << std::setw(20) << "Tuition Fee:" 
                  << "$" << std::fixed << std::setprecision(2) << structure.tuitionFee << "\n";
        std::cout << std::left << std::setw(20) << "Lab Fee:" 
                  << "$" << structure.labFee << "\n";
        std::cout << std::left << std::setw(20) << "Library Fee:" 
                  << "$" << structure.libraryFee << "\n";
        std::cout << std::left << std::setw(20) << "Sports Fee:" 
                  << "$" << structure.sportsFee << "\n";
        std::cout << std::left << std::setw(20) << "Other Fees:" 
                  << "$" << structure.otherFees << "\n";
        std::cout << "-----------------------------------\n";
        std::cout << std::left << std::setw(20) << "TOTAL DUE:" 
                  << "$" << structure.total() << "\n";
        std::cout << std::left << std::setw(20) << "TOTAL PAID:" 
                  << "$" << getTotalPaid() << "\n";
        std::cout << std::left << std::setw(20) << "BALANCE DUE:" 
                  << "$" << getBalanceDue() << "\n";
        if (isFullyPaid()) std::cout << "Status: FULLY PAID\n";
        else std::cout << "Status: PARTIAL\n";

        if (!payments.empty()) {
            std::cout << "\n--- Payment History ---\n";
            std::cout << std::left << std::setw(12) << "Date"
                      << std::setw(10) << "Amount"
                      << std::setw(15) << "Method"
                      << "Receipt\n";
            for (const auto& p : payments) {
                std::cout << std::left << std::setw(12) << p.date
                          << "$" << std::setw(9) << std::fixed << std::setprecision(2) << p.amount
                          << std::setw(15) << p.method
                          << p.receiptNo << "\n";
            }
        }
    }
};

#endif