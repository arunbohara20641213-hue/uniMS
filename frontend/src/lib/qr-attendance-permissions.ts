import type { Course, User, UserRole } from "@/lib/types";

export type RequestUser = Pick<User, "id" | "name" | "role" | "linkedId">;

export function canManageCourse(user: RequestUser, course: Course): boolean {
  return user.role === "Admin"
    || (user.role === "Faculty" && Boolean(user.linkedId) && course.instructorId === user.linkedId);
}

export function hasRole(user: RequestUser | null, roles: UserRole[]): user is RequestUser {
  return user !== null && roles.includes(user.role);
}
