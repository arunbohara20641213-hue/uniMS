import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { createPgConfig } from "@electric-sql/pglite/node-postgres";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import {
  createQrAttendanceToken,
  hashQrAttendanceToken,
  isQrAttendanceToken,
  isQrSessionId,
  parseQrSessionDuration,
} from "./qr-attendance";
import {
  closeQrAttendanceSession,
  createQrAttendanceSession,
  findQrAttendanceSessionByTokenHash,
  listStudentQrAttendance,
  recordQrAttendanceCheckin,
  rotateQrAttendanceSessionToken,
} from "./qr-attendance-store";
import { canManageCourse, hasRole } from "./qr-attendance-permissions";

describe("QR attendance token helpers", () => {
  it("creates unguessable-format tokens and stores only deterministic hashes", () => {
    const token = createQrAttendanceToken();
    expect(isQrAttendanceToken(token)).toBe(true);
    expect(hashQrAttendanceToken(token)).toHaveLength(64);
    expect(hashQrAttendanceToken(token)).toBe(hashQrAttendanceToken(token));
    expect(hashQrAttendanceToken(token)).not.toBe(token);
  });

  it("accepts only whole session durations from one to thirty minutes", () => {
    expect(parseQrSessionDuration(undefined)).toBe(5);
    expect(parseQrSessionDuration(1)).toBe(1);
    expect(parseQrSessionDuration(30)).toBe(30);
    expect(parseQrSessionDuration(0)).toBeNull();
    expect(parseQrSessionDuration(31)).toBeNull();
    expect(parseQrSessionDuration(2.5)).toBeNull();
    expect(parseQrSessionDuration("5")).toBeNull();
  });

  it("accepts UUID session IDs and rejects malformed IDs before database lookup", () => {
    expect(isQrSessionId("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isQrSessionId("not-a-session-id")).toBe(false);
  });
});

describe("QR attendance permissions", () => {
  const course = {
    courseCode: "TEST-101",
    title: "Test course",
    credits: 3,
    department: "Testing",
    instructorId: "faculty-1",
    maxCapacity: 30,
    enrolledStudents: [],
  };

  it("limits faculty to assigned courses while admins can manage all courses", () => {
    expect(canManageCourse({ id: "f1", name: "Faculty", role: "Faculty", linkedId: "faculty-1" }, course)).toBe(true);
    expect(canManageCourse({ id: "f2", name: "Other", role: "Faculty", linkedId: "faculty-2" }, course)).toBe(false);
    expect(canManageCourse({ id: "admin", name: "Admin", role: "Admin" }, course)).toBe(true);
    expect(hasRole({ id: "student", name: "Student", role: "Student" }, ["Student"])).toBe(true);
  });
});

describe("QR attendance persistence", () => {
  let database: PGlite;
  let pool: Pool;

  beforeAll(async () => {
    database = new PGlite();
    await database.waitReady;
    pool = new Pool(createPgConfig(database));
    const migrationPath = path.resolve(process.cwd(), "..", "database", "migrations", "001_qr_attendance.sql");
    await pool.query(await fs.readFile(migrationPath, "utf8"));
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE qr_attendance_sessions CASCADE");
  });

  afterAll(async () => {
    await pool.end();
    await database.close();
  });

  async function createSession(sessionId: string, token: string) {
    return createQrAttendanceSession(pool, {
      sessionId,
      courseCode: "TEST-101",
      createdByUserId: "faculty-user",
      tokenHash: hashQrAttendanceToken(token),
      expectedStudentCount: 2,
      durationMinutes: 1,
    });
  }

  it("records one check-in per student and enrollment, and reports attendance history", async () => {
    const token = createQrAttendanceToken();
    await createSession("00000000-0000-4000-8000-000000000001", token);
    const input = {
      tokenHash: hashQrAttendanceToken(token),
      enrollmentId: "ENR-1",
      studentId: "student-1",
    };

    await expect(recordQrAttendanceCheckin(pool, input)).resolves.toBe("created");
    await expect(recordQrAttendanceCheckin(pool, input)).resolves.toBe("duplicate");
    await expect(recordQrAttendanceCheckin(pool, {
      ...input,
      enrollmentId: "ENR-2",
    })).resolves.toBe("duplicate");
    await expect(recordQrAttendanceCheckin(pool, {
      ...input,
      tokenHash: hashQrAttendanceToken(createQrAttendanceToken()),
    })).resolves.toBe("invalid");

    const history = await listStudentQrAttendance(pool, "student-1", ["TEST-101"]);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      courseCode: "TEST-101",
      expectedStudentCount: 2,
    });
    expect(history[0]?.checkedInAt).toBeInstanceOf(Date);
  });

  it("invalidates old QR tokens when a session token is rotated", async () => {
    const oldToken = createQrAttendanceToken();
    const newToken = createQrAttendanceToken();
    const sessionId = "00000000-0000-4000-8000-000000000002";
    await createSession(sessionId, oldToken);

    await expect(rotateQrAttendanceSessionToken(pool, sessionId, hashQrAttendanceToken(newToken))).resolves.toBe(true);
    await expect(findQrAttendanceSessionByTokenHash(pool, hashQrAttendanceToken(oldToken))).resolves.toBeNull();
    await expect(recordQrAttendanceCheckin(pool, {
      tokenHash: hashQrAttendanceToken(oldToken),
      enrollmentId: "ENR-1",
      studentId: "student-1",
    })).resolves.toBe("invalid");
    await expect(recordQrAttendanceCheckin(pool, {
      tokenHash: hashQrAttendanceToken(newToken),
      enrollmentId: "ENR-1",
      studentId: "student-1",
    })).resolves.toBe("created");
  });

  it("rejects check-ins after a session is closed or has expired", async () => {
    const closedToken = createQrAttendanceToken();
    const closedId = "00000000-0000-4000-8000-000000000003";
    await createSession(closedId, closedToken);
    await closeQrAttendanceSession(pool, closedId);
    await expect(recordQrAttendanceCheckin(pool, {
      tokenHash: hashQrAttendanceToken(closedToken),
      enrollmentId: "ENR-1",
      studentId: "student-1",
    })).resolves.toBe("expired");

    const expiredToken = createQrAttendanceToken();
    const expiredId = "00000000-0000-4000-8000-000000000004";
    await createSession(expiredId, expiredToken);
    await pool.query(
      `UPDATE qr_attendance_sessions
       SET created_at = CURRENT_TIMESTAMP - INTERVAL '2 minutes',
           expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute'
       WHERE session_id = $1`,
      [expiredId],
    );
    await expect(recordQrAttendanceCheckin(pool, {
      tokenHash: hashQrAttendanceToken(expiredToken),
      enrollmentId: "ENR-1",
      studentId: "student-1",
    })).resolves.toBe("expired");
  });
});
