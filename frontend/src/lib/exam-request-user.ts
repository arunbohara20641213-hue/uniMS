import type { NextRequest } from "next/server";
import { getUsers } from "./data";
import { verifyToken } from "./auth";
import type { User, UserRole } from "./types";

export type ExamRequestUser = Pick<User, "id" | "name" | "role" | "linkedId">;

export async function getExamRequestUser(req: NextRequest): Promise<ExamRequestUser | null> {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;
  const user = (await getUsers()).find((candidate) => candidate.id === payload.id);
  if (!user) return null;
  return { id: user.id, name: user.name, role: user.role, linkedId: user.linkedId };
}

export function hasExamRole(user: ExamRequestUser | null, roles: UserRole[]): user is ExamRequestUser {
  return user !== null && roles.includes(user.role);
}

export async function readExamRequestBody(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? body as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}
