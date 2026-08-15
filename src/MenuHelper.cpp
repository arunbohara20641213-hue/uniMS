#include "MenuHelper.h"
#include "Utils.h"
#include <iostream>
#include <limits>
#include <iomanip>
#include <sstream>
#include <algorithm>

namespace menu {

void clearScreen() {
#ifdef _WIN32
    std::system("cls");
#else
    std::system("clear");
#endif
}

void pause() {
    std::cout << "\nPress Enter to continue...";
    std::cin.get();
}

void header(const std::string& title) {
    std::cout << "\n" << utils::repeatChar('=', 56) << "\n";
    std::cout << "  " << title << "\n";
    std::cout << utils::repeatChar('=', 56) << "\n";
}

void subheader(const std::string& title) {
    std::cout << "\n--- " << title << " ---\n";
}

bool confirm(const std::string& prompt) {
    std::string input;
    while (true) {
        std::cout << prompt << " (y/n): ";
        std::getline(std::cin, input);
        input = utils::trim(input);
        if (input == "y" || input == "Y") return true;
        if (input == "n" || input == "N") return false;
        std::cout << "Please enter y or n.\n";
    }
}

int readInt(const std::string& prompt, int min, int max) {
    std::string input;
    int value;
    while (true) {
        std::cout << prompt;
        std::getline(std::cin, input);
        input = utils::trim(input);
        try {
            value = std::stoi(input);
            if (value >= min && value <= max) return value;
            std::cout << "Enter a value between " << min << " and " << max << ".\n";
        } catch (...) {
            std::cout << "Invalid number.\n";
        }
    }
}

double readDouble(const std::string& prompt, double min) {
    std::string input;
    double value;
    while (true) {
        std::cout << prompt;
        std::getline(std::cin, input);
        input = utils::trim(input);
        try {
            value = std::stod(input);
            if (value >= min) return value;
            std::cout << "Value must be at least " << min << ".\n";
        } catch (...) {
            std::cout << "Invalid number.\n";
        }
    }
}

std::string readString(const std::string& prompt) {
    std::string input;
    std::cout << prompt;
    std::getline(std::cin, input);
    return utils::trim(input);
}

std::string readNonEmpty(const std::string& prompt) {
    std::string input;
    while (true) {
        std::cout << prompt;
        std::getline(std::cin, input);
        input = utils::trim(input);
        if (!input.empty()) return input;
        std::cout << "This field cannot be empty.\n";
    }
}

std::string readDate(const std::string& prompt) {
    std::string input;
    while (true) {
        std::cout << prompt;
        std::getline(std::cin, input);
        input = utils::trim(input);
        if (utils::isValidDate(input)) return input;
        std::cout << "Use YYYY-MM-DD format.\n";
    }
}

void printTable(const std::vector<std::string>& headers,
                const std::vector<std::vector<std::string>>& rows,
                int colWidth) {
    if (headers.empty()) return;

    auto drawSep = [&]() {
        std::cout << "+";
        for (size_t i = 0; i < headers.size(); ++i)
            std::cout << utils::repeatChar('-', colWidth) << "+";
        std::cout << "\n";
    };

    drawSep();
    std::cout << "|";
    for (const auto& h : headers)
        std::cout << std::left << std::setw(colWidth) << h.substr(0, colWidth - 1) << "|";
    std::cout << "\n";
    drawSep();

    for (const auto& row : rows) {
        std::cout << "|";
        for (const auto& cell : row)
            std::cout << std::left << std::setw(colWidth) << cell.substr(0, colWidth - 1) << "|";
        std::cout << "\n";
    }
    drawSep();
}

int showMenu(const std::string& title,
             const std::vector<std::string>& options) {
    header(title);
    for (size_t i = 0; i < options.size(); ++i)
        std::cout << "  " << (i + 1) << ". " << options[i] << "\n";
    std::cout << "  0. Back\n";
    return readInt("Choice: ", 0, static_cast<int>(options.size()));
}

void readForm(const std::string& title,
              const std::vector<Field>& fields,
              const std::vector<IntField>& intFields,
              const std::vector<DoubleField>& doubleFields) {
    subheader(title);
    for (const auto& f : fields) {
        if (f.isDate) *f.value = readDate(f.label);
        else if (f.required) *f.value = readNonEmpty(f.label);
        else *f.value = readString(f.label);
    }
    for (const auto& f : intFields)
        *f.value = readInt(f.label, f.min, f.max);
    for (const auto& f : doubleFields)
        *f.value = readDouble(f.label, f.min);
}

}
