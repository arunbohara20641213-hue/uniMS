import { createHash, randomBytes } from "node:crypto";

export const DEFAULT_QR_SESSION_MINUTES = 5;
export const MIN_QR_SESSION_MINUTES = 1;
export const MAX_QR_SESSION_MINUTES = 30;

export function createQrAttendanceToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashQrAttendanceToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isQrAttendanceToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function isQrSessionId(sessionId: unknown): sessionId is string {
  return typeof sessionId === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId);
}

export function parseQrSessionDuration(value: unknown): number | null {
  if (value === undefined) return DEFAULT_QR_SESSION_MINUTES;
  if (
    typeof value !== "number"
    || !Number.isInteger(value)
    || value < MIN_QR_SESSION_MINUTES
    || value > MAX_QR_SESSION_MINUTES
  ) {
    return null;
  }
  return value;
}
