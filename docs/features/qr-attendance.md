# QR-based attendance

Atrium supports short-lived, course-specific attendance sessions in addition to the existing manual, date-based attendance records. Faculty can create a session for a course they teach, display its QR code, rotate the code, close the session, and review check-ins and the session attendance rate. Students scan the code from Atrium or enter its token and can review their own attendance history.

## Architecture

- Session and check-in records are stored in PostgreSQL tables created by `database/migrations/001_qr_attendance.sql`.
- Courses, user accounts, student records, and enrollment eligibility continue to come from Atrium's existing JSON files. The QR feature does not migrate or replace those stores.
- The server generates a random 256-bit token for each session and stores only its SHA-256 digest. Rotating a session token invalidates the previously displayed QR code.
- The check-in API obtains the student ID from the authenticated account's `linkedId`; it never accepts the identity or attendance status from the browser.
- A database uniqueness constraint prevents the same enrollment or student from checking in twice for one session. Check-ins are accepted only while the matching session remains open and unexpired.
- Faculty authorization is checked against the course instructor record on every management request. Admins can manage all course sessions.
- Student history and per-session attendance rates are scoped to the authenticated student or authorized course manager.

## PostgreSQL setup

1. Create a PostgreSQL database and user for Atrium.
2. From the repository root, set a connection string and apply the additive migration:

   ```powershell
   $databaseUrl = "postgresql://USER:PASSWORD@localhost:5432/unims"
   psql $databaseUrl -f database/migrations/001_qr_attendance.sql
   ```

   In a POSIX shell, set `export DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/unims"` first, then run `psql "$DATABASE_URL" -f database/migrations/001_qr_attendance.sql`.
3. In `frontend/.env.local`, set `DATABASE_URL` to the same connection string. `frontend/.env.example` includes a commented example.
4. Start Atrium with `npm run dev` from `frontend/`.
5. Faculty can open **Attendance → Manage QR sessions**. Students can open **Attendance → Scan QR** or **My QR history**.

The QR API returns HTTP 503 when `DATABASE_URL` is unset. Existing manual attendance and JSON-backed parts of Atrium continue to work without PostgreSQL.

## Session behavior

- Session validity defaults to five minutes and can be set from one to thirty minutes.
- QR tokens are session-specific and are never returned by session-list or report endpoints.
- A manager can generate a fresh QR code while a session is active; the previous token is immediately invalidated.
- Each new session records the active enrollment count at creation for its report denominator. Check-in eligibility is verified against the current active enrollment records.
- A student can check in once per session. Closed, expired, unknown, and duplicate codes are rejected with explicit API errors.
- Camera scanning requires browser camera permission and a secure context (HTTPS, or localhost). The student can enter a scanned token manually if camera access is unavailable.

## Testing

From `frontend/`, run:

```powershell
npm test -- src/lib/qr-attendance.test.ts
npm run typecheck
```

The QR attendance persistence tests run the PostgreSQL migration and store operations against PGlite, covering valid check-ins, duplicate prevention, token rotation, unknown tokens, closed sessions, expiration, and student history. These tests do not require a separate PostgreSQL server. A deployment should still verify its configured PostgreSQL instance and migration process.
