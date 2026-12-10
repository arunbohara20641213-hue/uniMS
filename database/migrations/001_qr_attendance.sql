CREATE TABLE IF NOT EXISTS qr_attendance_sessions (
    session_id UUID PRIMARY KEY,
    course_code TEXT NOT NULL,
    created_by_user_id TEXT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expected_student_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    closed_at TIMESTAMPTZ,
    CONSTRAINT qr_attendance_session_expiry CHECK (expires_at > created_at),
    CONSTRAINT qr_attendance_expected_student_count CHECK (expected_student_count >= 0)
);

CREATE INDEX IF NOT EXISTS qr_attendance_sessions_course_created_idx
    ON qr_attendance_sessions (course_code, created_at DESC);

CREATE TABLE IF NOT EXISTS qr_attendance_checkins (
    checkin_id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES qr_attendance_sessions(session_id) ON DELETE CASCADE,
    enrollment_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    checked_in_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT qr_attendance_one_checkin_per_enrollment
        UNIQUE (session_id, enrollment_id),
    CONSTRAINT qr_attendance_one_checkin_per_student
        UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS qr_attendance_checkins_student_time_idx
    ON qr_attendance_checkins (student_id, checked_in_at DESC);
