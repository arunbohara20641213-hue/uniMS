import { hashPassword } from "../src/lib/auth";

const users = [
  { id: "admin-001", name: "Admin", email: "admin", role: "Admin" as const, password: "admin123", linkedId: "" },
  { id: "fac-001", name: "Dr. Smith", email: "faculty1", role: "Faculty" as const, password: "faculty123", linkedId: "FAC001" },
  { id: "stu-001", name: "Alice Johnson", email: "student1", role: "Student" as const, password: "student123", linkedId: "S001" },
  { id: "stu-002", name: "Bob Williams", email: "student2", role: "Student" as const, password: "student123", linkedId: "S002" },
];

const seeded = users.map(u => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  passwordHash: hashPassword(u.password),
  linkedId: u.linkedId,
}));

console.log(JSON.stringify(seeded, null, 2));
