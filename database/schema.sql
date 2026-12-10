CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('Admin', 'Faculty', 'Student')),
    password_hash TEXT NOT NULL,
    linked_id TEXT
);

CREATE TABLE IF NOT EXISTS departments (
    name TEXT PRIMARY KEY,
    hod_id TEXT
);

CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    date_of_birth TEXT,
    roll_number TEXT UNIQUE,
    department TEXT REFERENCES departments(name),
    semester INTEGER NOT NULL DEFAULT 1,
    cgpa DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS faculty (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    date_of_birth TEXT,
    employee_id TEXT UNIQUE,
    department TEXT REFERENCES departments(name),
    designation TEXT,
    salary DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS courses (
    course_code TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    credits INTEGER NOT NULL CHECK (credits > 0),
    department TEXT REFERENCES departments(name),
    instructor_id TEXT REFERENCES faculty(id),
    max_capacity INTEGER NOT NULL CHECK (max_capacity >= 0)
);

CREATE TABLE IF NOT EXISTS enrollments (
    enrollment_id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id),
    course_code TEXT NOT NULL REFERENCES courses(course_code),
    enrollment_date TEXT NOT NULL,
    grade TEXT,
    status TEXT NOT NULL CHECK (status IN ('Active', 'Dropped', 'Completed')),
    UNIQUE (student_id, course_code)
);

CREATE TABLE IF NOT EXISTS grade_components (
    enrollment_id TEXT NOT NULL REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    max_score DOUBLE PRECISION NOT NULL,
    weight DOUBLE PRECISION NOT NULL,
    score_earned DOUBLE PRECISION NOT NULL DEFAULT 0,
    is_entered BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (enrollment_id, name)
);

CREATE TABLE IF NOT EXISTS gradebooks (
    enrollment_id TEXT PRIMARY KEY REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
    finalized BOOLEAN NOT NULL DEFAULT FALSE,
    letter_grade TEXT,
    gpa_points DOUBLE PRECISION,
    percentage DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS attendance (
    enrollment_id TEXT NOT NULL REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
    record_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Present', 'Absent', 'Late', 'Excused')),
    notes TEXT,
    PRIMARY KEY (enrollment_id, record_date)
);

CREATE TABLE IF NOT EXISTS fee_accounts (
    student_id TEXT PRIMARY KEY REFERENCES students(id),
    tuition_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
    lab_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
    library_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
    sports_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
    other_fees DOUBLE PRECISION NOT NULL DEFAULT 0,
    due_date TEXT
);

CREATE TABLE IF NOT EXISTS fee_payments (
    student_id TEXT NOT NULL REFERENCES fee_accounts(student_id) ON DELETE CASCADE,
    payment_date TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL CHECK (amount >= 0),
    method TEXT NOT NULL,
    receipt_no TEXT PRIMARY KEY,
    notes TEXT
);
