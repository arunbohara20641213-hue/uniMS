import type { NextRequest } from "next/server";
import { getUsers } from "./data";
import { verifyToken } from "./auth";
import type { User, UserRole } from "./types";

export type ApiUser = Pick<User, "id" | "name" | "role" | "linkedId">;

export async function getApiUser(req: NextRequest): Promise<ApiUser | null> {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;
  const user = (await getUsers()).find((candidate) => candidate.id === payload.id);
  if (!user) return null;
  return { id: user.id, name: user.name, role: user.role, linkedId: user.linkedId };
}

export function hasApiRole(user: ApiUser | null, roles: UserRole[]): user is ApiUser {
  return user !== null && roles.includes(user.role);
}

export async function readJsonObject(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}
