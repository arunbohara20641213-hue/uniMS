#include "Person.h"

Person::Person(std::string id, std::string name, std::string phone,
               std::string email, std::string address, std::string dob)
    : id(std::move(id)), name(std::move(name)), phone(std::move(phone)),
      email(std::move(email)), address(std::move(address)), dateOfBirth(std::move(dob)) {}

std::string Person::getId() const { return id; }
std::string Person::getName() const { return name; }
std::string Person::getPhone() const { return phone; }
std::string Person::getEmail() const { return email; }
std::string Person::getAddress() const { return address; }
std::string Person::getDateOfBirth() const { return dateOfBirth; }

void Person::setName(const std::string& n) { name = n; }
void Person::setPhone(const std::string& p) { phone = p; }
void Person::setEmail(const std::string& e) { email = e; }
void Person::setAddress(const std::string& a) { address = a; }
void Person::setDateOfBirth(const std::string& d) { dateOfBirth = d; }
