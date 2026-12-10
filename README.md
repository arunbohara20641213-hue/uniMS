<div align="center">

# UniversityMS

### A practical university management system with a C++ console app and a web-based registrar portal.

[![CI](https://github.com/arunbohara20641213-hue/uniMS/actions/workflows/ci.yml/badge.svg)](https://github.com/arunbohara20641213-hue/uniMS/actions/workflows/ci.yml)
![C++17](https://img.shields.io/badge/C%2B%2B-17-00599C?logo=cplusplus&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7%2B-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-not--specified-lightgrey)

<br />

<img src="docs/images/dashboard.png" alt="Atrium registrar dashboard with university overview cards" width="100%" />

<br />

**Explore the Atrium interface**

<img src="docs/images/atrium-tour.gif" alt="Animated walkthrough of the dashboard, course catalog, and add-course form" width="90%" />

<sub>Real screens from the local demo app. The GIF cycles through the dashboard, course list, and course form.</sub>

</div>

---

<details open>
<summary><strong>On this page</strong></summary>

- [What is UniMS?](#what-is-unims)
- [Highlights](#highlights)
- [Atrium web preview](#atrium-web-preview)
- [Quick start](#quick-start)
- [Build and test](#build-and-test)
- [How it is organized](#how-it-is-organized)
- [Data and security notes](#data-and-security-notes)
- [Contributing](#contributing)

</details>

## What is UniMS?

UniMS is a university management system with two standalone applications:

| Application | What it does | Persistence |
|---|---|---|
| **C++ console app** | Menu-driven management for people, academics, grades, attendance, fees, and reports | CSV files in `data/` |
| **Atrium web app** | Browser dashboards and CRUD pages for Admin, Faculty, and Student roles | JSON files in `frontend/data/`; PostgreSQL for QR attendance sessions |

The applications model similar university entities, but **do not currently share a database, API, or synchronized data**. This repository is a learning/prototype project; see [Data and security notes](#data-and-security-notes) before using it with real institutional records.

## Highlights

<details open>
<summary><strong>Atrium web application</strong></summary>

- Role-aware dashboards for administrators, faculty, and students
- Manage students, faculty, departments, courses, and enrollments
- Configure course prerequisites and enforce completed-course eligibility during enrollment
- View and maintain gradebooks, attendance, and student fee accounts
- Create short-lived QR attendance sessions, scan check-ins, and view attendance reports
- Generate weekly timetables with faculty availability, classroom allocation, and conflict detection
- Schedule examinations with room/invigilator allocation, conflict detection, and course announcements
- View semester-grouped academic transcripts with credit-weighted GPA and downloadable PDFs
- Receive course announcements, attendance alerts, and fee/exam reminders in a read/unread notification center
- Next.js App Router API endpoints for the web application
- Signed session cookies and password verification
- Responsive tables, search, detail pages, and create forms

</details>

<details>
<summary><strong>C++17 console application</strong></summary>

- Add, remove, search, and list students and faculty
- Manage departments, courses, instructor assignments, and enrollment capacity
- Record attendance and calculate summaries
- Create grade components, enter scores, and finalize grades
- Track fee charges and payments
- Load and save university records as CSV

</details>

<details>
<summary><strong>Feature guide</strong></summary>

| Area | Available workflows |
|---|---|
| People | Student and faculty records, search, profile details |
| Academics | Departments, courses, prerequisites, enrollment, capacity checks |
| Grades | Grade components, scores, final grades, GPA points, downloadable transcripts |
| Attendance | Dated manual records plus expiring QR sessions, duplicate-safe check-ins, history, and reports |
| Timetable | [Weekly generation](docs/features/timetable-generation.md), faculty availability, classroom allocation, and role-specific views |
| Examinations | Course exams, rooms, invigilators, conflict checks, and student announcements |
| Notifications | Read/unread history, course announcements, attendance alerts, and fee/exam reminders |
| Fees | Charges, payment history, balance due |
| Reports | System counts and detailed entity listings |

</details>

## Atrium web preview

The screens below are captured from the running app with its sample data. Use the animated tour above to see the dashboard-to-course workflow.

<details>
<summary><strong>Course catalog</strong></summary>

Browse the catalog, search by course code or title, and start adding a course.

<img src="docs/images/courses.png" alt="Atrium course catalog showing a course, credits, department, capacity, and add-course action" width="100%" />

</details>

<details>
<summary><strong>Add a course</strong></summary>

The course form collects the course code, title, department, credits, and maximum capacity.

<img src="docs/images/new-course.png" alt="Atrium add-course form with course code, title, department, credits, and capacity fields" width="100%" />

</details>

## Quick start

### 1. Get the code

```bash
git clone https://github.com/arunbohara20641213-hue/uniMS.git
cd uniMS
```

### 2. Run Atrium

You need **Node.js 20.9 or newer** and npm.

```bash
cd frontend
npm ci
```

Set a local-only signing secret before starting. Generate a value with Node:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Copy `.env.example` to `.env.local` from inside `frontend/` (use `cp .env.example .env.local` in a POSIX shell or `Copy-Item .env.example .env.local` in PowerShell). Replace the placeholder `AUTH_SECRET` with the generated value, then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

<details>
<summary><strong>Local demo accounts</strong></summary>

The checked-in sample user data includes demo accounts for local exploration:

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Faculty | `faculty1` | `faculty123` |
| Student | `student1` | `student123` |
| Student | `student2` | `student123` |

These are **demo-only credentials**. Replace them and the sample data before deploying or using the app beyond a local demo.

</details>

### 3. Build the C++ console app

Install CMake 3.14+ and a C++17 compiler, then from the repository root:

```bash
cmake -S . -B build
cmake --build build --config Release
```

Run the executable generated in the build directory (for example, `build/Release/UniversityMS.exe` with Visual Studio, or `build/UniversityMS.exe` with MinGW). Run it from a working directory containing a `data/` folder so CSV data can be loaded and saved.

## Build and test

### Frontend

```bash
cd frontend
npm test
npm run typecheck
npm run build
npm audit --omit=dev
```

### C++

```bash
cmake -S . -B build
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure
```

The current C++ test target covers course enrollment capacity, duplicate enrollment, and dropping a student. Frontend tests cover password/session behavior, QR attendance token and PostgreSQL persistence behavior, timetable conflict detection, generation, and JSON persistence, exam date, time, resource, and student conflict validation, transcript calculations/PDF output, notification audience, authorization, read status, and event triggers, and prerequisite rules, cycle prevention, and enrollment eligibility. GitHub Actions runs the available test/build checks on pushes and pull requests.

## How it is organized

```text
.
├── CMakeLists.txt
├── include/                 # C++ domain interfaces
├── src/                     # C++ domain logic and console menus
├── tests/                   # CTest domain smoke tests
├── data/                    # CSV files created/used by the C++ app
├── database/
│   ├── migrations/          # Additive QR attendance migration
│   └── schema.sql           # Reference schema; not connected to either app
├── docs/
│   ├── features/            # Feature architecture and setup guides
│   └── images/              # README screenshots and animated tour
├── .github/workflows/       # CI build and test workflow
└── frontend/
    ├── data/                # JSON data used by Atrium, including schedules, exams, and notifications
    └── src/
        ├── app/             # Pages and API routes
        ├── lib/             # Domain types, auth, and JSON access helpers
        └── proxy.ts         # Route/session checks
```

### Request and data flow

```mermaid
flowchart LR
    subgraph Web["Atrium · Next.js"]
        Browser[Browser UI] --> Routes[App pages and API routes]
        Routes --> Auth[Session and role checks]
        Routes --> Json[(frontend/data/*.json)]
        QR[QR attendance APIs] --> Pg[(PostgreSQL QR tables)]
    end

    subgraph Console["UniversityMS · C++17"]
        Menu[Console menus] --> Domain[University domain model]
        Domain --> Csv[(data/*.csv)]
    end

    Web -. separate store .- Console
```

The `database/schema.sql` file remains reference-only. QR attendance is the first additive PostgreSQL-backed Atrium feature; its setup and migration are documented in [QR-based attendance](docs/features/qr-attendance.md). Timetables, examinations, transcripts, notifications, and course prerequisites use the existing JSON-backed records; see [Timetable generation](docs/features/timetable-generation.md), [Examination scheduling](docs/features/exam-scheduling.md), [Transcript PDF generation](docs/features/transcript-pdf.md), [Student notifications](docs/features/student-notifications.md), and [Course prerequisites](docs/features/course-prerequisites.md) for their rules, access scopes, and persistence details. Other Atrium records and the C++ application continue using their existing JSON and CSV stores.

### Enable QR attendance

QR attendance requires PostgreSQL; it does not change the setup for the existing JSON-backed workflows. From the repository root, apply the additive migration using your PostgreSQL connection string:

```powershell
$databaseUrl = "postgresql://USER:PASSWORD@localhost:5432/unims"
psql $databaseUrl -f database/migrations/001_qr_attendance.sql
```

Then set the same `DATABASE_URL` in `frontend/.env.local`. The full setup, roles, session behavior, and test instructions are in [docs/features/qr-attendance.md](docs/features/qr-attendance.md). Without the database configuration, QR endpoints report that the feature is unavailable while legacy attendance remains usable.

## Data and security notes

- **Separate stores:** the C++ app uses CSV, most Atrium data uses JSON, and QR attendance uses its own PostgreSQL tables. These stores are not synchronized.
- **Prototype persistence:** JSON/CSV files are suitable for local learning and demos, not concurrent multi-instance production use or as a substitute for database backups.
- **Authentication secret:** `AUTH_SECRET` is required. Keep `.env.local` private; never commit a real secret.
- **Demo users:** sample credentials are public and must not be used for real accounts.
- **Password hashes:** new hashes use per-password random salts; legacy seeded hashes are upgraded at login.
- **Database migration:** QR attendance requires its documented PostgreSQL migration; it does not migrate or replace existing JSON/CSV data.
- **No license file:** no open-source license is currently specified. Ask the maintainers before reusing or redistributing the project.

## Contributing

1. Create a branch for your change.
2. Keep the C++ domain behavior and TypeScript domain types consistent where applicable.
3. Run the relevant tests and builds from [Build and test](#build-and-test).
4. Update this guide when setup, workflows, or data formats change.

---

<div align="center">

**Built as a university management systems project**

[Back to top](#universityms)

</div>
