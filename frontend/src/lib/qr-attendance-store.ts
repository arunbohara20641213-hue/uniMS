import { randomUUID } from "node:crypto";
import type { Pool, QueryResultRow } from "pg";

export interface QrAttendanceSession extends QueryResultRow {
  sessionId: string;
  courseCode: string;
  createdByUserId: string;
  expectedStudentCount: number;
  createdAt: Date;
  expiresAt: Date;
  closedAt: Date | null;
  checkinCount: number;
  expired?: boolean;
}

export interface QrAttendanceCheckin extends QueryResultRow {
  checkinId: string;
  sessionId: string;
  enrollmentId: string;
  studentId: string;
  checkedInAt: Date;
}

export type CheckinResult = "created" | "duplicate" | "expired" | "invalid";

const SESSION_COLUMNS = `
  s.session_id AS "sessionId",
  s.course_code AS "courseCode",
  s.created_by_user_id AS "createdByUserId",
  s.expected_student_count AS "expectedStudentCount",
  s.created_at AS "createdAt",
  s.expires_at AS "expiresAt",
  s.closed_at AS "closedAt",
  COUNT(c.checkin_id)::int AS "checkinCount"
`;

export async function createQrAttendanceSession(
  pool: Pool,
  input: {
    sessionId: string;
    courseCode: string;
    createdByUserId: string;
    tokenHash: string;
    expectedStudentCount: number;
    durationMinutes: number;
  },
): Promise<QrAttendanceSession> {
  const result = await pool.query<QrAttendanceSession>(
    `INSERT INTO qr_attendance_sessions
       (session_id, course_code, created_by_user_id, token_hash, expected_student_count, expires_at)
    VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP + ($6 * INTERVAL '1 minute'))
     RETURNING
       session_id AS "sessionId",
       course_code AS "courseCode",
       created_by_user_id AS "createdByUserId",
       expected_student_count AS "expectedStudentCount",
       created_at AS "createdAt",
       expires_at AS "expiresAt",
       closed_at AS "closedAt",
       0::int AS "checkinCount"`,
    [
      input.sessionId,
      input.courseCode,
      input.createdByUserId,
      input.tokenHash,
      input.expectedStudentCount,
      input.durationMinutes,
    ],
  );
  const session = result.rows[0];
  if (!session) throw new Error("The attendance session was not saved.");
  return session;
}

export async function listQrAttendanceSessions(
  pool: Pool,
  courseCodes: string[],
): Promise<QrAttendanceSession[]> {
  if (courseCodes.length === 0) return [];
  const result = await pool.query<QrAttendanceSession>(
    `SELECT ${SESSION_COLUMNS}
     FROM qr_attendance_sessions s
     LEFT JOIN qr_attendance_checkins c ON c.session_id = s.session_id
     WHERE s.course_code = ANY($1::text[])
     GROUP BY s.session_id
     ORDER BY s.created_at DESC`,
    [courseCodes],
  );
  return result.rows;
}

export async function getQrAttendanceSession(
  pool: Pool,
  sessionId: string,
): Promise<QrAttendanceSession | null> {
  const result = await pool.query<QrAttendanceSession>(
    `SELECT ${SESSION_COLUMNS}
     FROM qr_attendance_sessions s
     LEFT JOIN qr_attendance_checkins c ON c.session_id = s.session_id
     WHERE s.session_id = $1
     GROUP BY s.session_id`,
    [sessionId],
  );
  return result.rows[0] ?? null;
}

export async function findQrAttendanceSessionByTokenHash(
  pool: Pool,
  tokenHash: string,
): Promise<QrAttendanceSession | null> {
  const result = await pool.query<QrAttendanceSession>(
    `SELECT ${SESSION_COLUMNS},
       (s.expires_at <= CURRENT_TIMESTAMP) AS expired
     FROM qr_attendance_sessions s
     LEFT JOIN qr_attendance_checkins c ON c.session_id = s.session_id
     WHERE s.token_hash = $1
     GROUP BY s.session_id`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export async function rotateQrAttendanceSessionToken(
  pool: Pool,
  sessionId: string,
  tokenHash: string,
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE qr_attendance_sessions
     SET token_hash = $2
     WHERE session_id = $1
       AND closed_at IS NULL
       AND expires_at > CURRENT_TIMESTAMP`,
    [sessionId, tokenHash],
  );
  return result.rowCount === 1;
}

export async function closeQrAttendanceSession(pool: Pool, sessionId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE qr_attendance_sessions
     SET closed_at = CURRENT_TIMESTAMP
     WHERE session_id = $1
       AND closed_at IS NULL`,
    [sessionId],
  );
  return result.rowCount === 1;
}

export async function listQrAttendanceCheckins(
  pool: Pool,
  sessionId: string,
): Promise<QrAttendanceCheckin[]> {
  const result = await pool.query<QrAttendanceCheckin>(
    `SELECT
       checkin_id AS "checkinId",
       session_id AS "sessionId",
       enrollment_id AS "enrollmentId",
       student_id AS "studentId",
       checked_in_at AS "checkedInAt"
     FROM qr_attendance_checkins
     WHERE session_id = $1
     ORDER BY checked_in_at`,
    [sessionId],
  );
  return result.rows;
}

export async function recordQrAttendanceCheckin(
  pool: Pool,
  input: { tokenHash: string; enrollmentId: string; studentId: string },
): Promise<CheckinResult> {
  const insert = await pool.query<QrAttendanceCheckin>(
    `WITH active_session AS (
       SELECT session_id
       FROM qr_attendance_sessions
       WHERE token_hash = $1
         AND closed_at IS NULL
         AND expires_at > CURRENT_TIMESTAMP
       FOR UPDATE
     )
     INSERT INTO qr_attendance_checkins
       (checkin_id, session_id, enrollment_id, student_id)
     SELECT $2, session_id, $3, $4
     FROM active_session
     ON CONFLICT DO NOTHING
     RETURNING
       checkin_id AS "checkinId",
       session_id AS "sessionId",
       enrollment_id AS "enrollmentId",
       student_id AS "studentId",
       checked_in_at AS "checkedInAt"`,
    [input.tokenHash, randomUUID(), input.enrollmentId, input.studentId],
  );
  if (insert.rows.length > 0) return "created";

  const session = await findQrAttendanceSessionByTokenHash(pool, input.tokenHash);
  if (!session) return "invalid";
  if (session.closedAt || session.expired) return "expired";
  return "duplicate";
}

export interface StudentQrAttendanceItem extends QueryResultRow {
  sessionId: string;
  courseCode: string;
  expectedStudentCount: number;
  createdAt: Date;
  expiresAt: Date;
  closedAt: Date | null;
  checkedInAt: Date | null;
}

export async function listStudentQrAttendance(
  pool: Pool,
  studentId: string,
  courseCodes: string[],
): Promise<StudentQrAttendanceItem[]> {
  if (courseCodes.length === 0) return [];
  const result = await pool.query<StudentQrAttendanceItem>(
    `SELECT
       s.session_id AS "sessionId",
       s.course_code AS "courseCode",
       s.expected_student_count AS "expectedStudentCount",
       s.created_at AS "createdAt",
       s.expires_at AS "expiresAt",
       s.closed_at AS "closedAt",
       c.checked_in_at AS "checkedInAt"
     FROM qr_attendance_sessions s
     LEFT JOIN qr_attendance_checkins c
       ON c.session_id = s.session_id AND c.student_id = $1
     WHERE s.course_code = ANY($2::text[])
     ORDER BY s.created_at DESC`,
    [studentId, courseCodes],
  );
  return result.rows;
}
