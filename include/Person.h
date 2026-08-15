#ifndef PERSON_H
#define PERSON_H

#include <string>
#include <iostream>

class Person {
protected:
    std::string id;
    std::string name;
    std::string phone;
    std::string email;
    std::string address;
    std::string dateOfBirth; // YYYY-MM-DD

public:
    Person() = default;
    Person(std::string id, std::string name, std::string phone,
           std::string email, std::string address, std::string dob);
    virtual ~Person() = default;

    // Getters
    std::string getId() const;
    std::string getName() const;
    std::string getPhone() const;
    std::string getEmail() const;
    std::string getAddress() const;
    std::string getDateOfBirth() const;

    // Setters
    void setName(const std::string& name);
    void setPhone(const std::string& phone);
    void setEmail(const std::string& email);
    void setAddress(const std::string& address);
    void setDateOfBirth(const std::string& dob);

    virtual void displayInfo() const = 0;
    virtual std::string getRole() const = 0;
};

#endif
