#ifndef UTILS_H
#define UTILS_H

#include <string>
#include <vector>
#include <sstream>

namespace utils {

    std::string trim(const std::string& str);
    bool isValidEmail(const std::string& email);
    bool isValidPhone(const std::string& phone);
    bool isValidDate(const std::string& date); // YYYY-MM-DD
    bool isPositiveNumber(double val);
    std::vector<std::string> split(const std::string& str, char delimiter);
    std::string toUpper(const std::string& str);
    std::string repeatChar(char c, int count);

    template<typename T>
    std::string join(const std::vector<T>& vec, char delimiter) {
        std::ostringstream oss;
        for (size_t i = 0; i < vec.size(); ++i) {
            if (i > 0) oss << delimiter;
            oss << vec[i];
        }
        return oss.str();
    }

}

#endif
