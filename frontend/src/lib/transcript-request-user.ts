import type { NextRequest } from "next/server";
import { getUsers } from "./data";
import { verifyToken } from "./auth";
import type { User } from "./types";

export type TranscriptRequestUser = Pick<User, "id" | "name" | "role" | "linkedId">;

export async function getTranscriptRequestUser(req: NextRequest): Promise<TranscriptRequestUser | null> {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;
  const user = (await getUsers()).find((candidate) => candidate.id === payload.id);
  if (!user) return null;
  return { id: user.id, name: user.name, role: user.role, linkedId: user.linkedId };
}

export function canAccessTranscript(user: TranscriptRequestUser | null, studentId: string): boolean {
  return user !== null && (
    user.role === "Admin"
    || (user.role === "Student" && user.linkedId === studentId)
  );
}
