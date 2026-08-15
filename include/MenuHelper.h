#ifndef MENU_HELPER_H
#define MENU_HELPER_H

#include <string>
#include <vector>
#include <climits>

namespace menu {

    void clearScreen();
    void pause();
    void header(const std::string& title);
    void subheader(const std::string& title);
    bool confirm(const std::string& prompt);
    int readInt(const std::string& prompt, int min = INT_MIN, int max = INT_MAX);
    double readDouble(const std::string& prompt, double min = 0.0);
    std::string readString(const std::string& prompt);
    std::string readNonEmpty(const std::string& prompt);
    std::string readDate(const std::string& prompt);

    void printTable(const std::vector<std::string>& headers,
                    const std::vector<std::vector<std::string>>& rows,
                    int colWidth = 18);

    int showMenu(const std::string& title,
                 const std::vector<std::string>& options);

    struct Field {
        std::string label;
        std::string* value;
        bool required = false;
        bool isDate = false;
    };

    struct IntField {
        std::string label;
        int* value;
        int min = 1;
        int max = INT_MAX;
    };

    struct DoubleField {
        std::string label;
        double* value;
        double min = 0.0;
    };

    void readForm(const std::string& title,
                  const std::vector<Field>& fields,
                  const std::vector<IntField>& intFields = {},
                  const std::vector<DoubleField>& doubleFields = {});

}

#endif
