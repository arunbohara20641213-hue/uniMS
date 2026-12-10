import { describe, expect, it } from "vitest";
import {
  hashPassword,
  isPasswordHashCurrent,
  verifyPassword,
  signToken,
  verifyToken,
} from "./auth";

describe("authentication", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("test-password");

    expect(isPasswordHashCurrent(hash)).toBe(true);
    await expect(verifyPassword("test-password", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("signs and verifies a session", async () => {
    process.env.AUTH_SECRET = "test-secret-at-least-32-characters";
    const token = await signToken({ id: "student-1", name: "Test Student", role: "Student" });
    const payload = await verifyToken(token);

    expect(payload).toMatchObject({
      id: "student-1",
      name: "Test Student",
      role: "Student",
    });
  });
});
