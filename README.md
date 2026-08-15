# UniversityMS

UniversityMS is a university management system that provides two interfaces to the same domain model:

1. **A C++17 console application** — a menu-driven CLI for managing students, faculty, courses, departments, enrollments, gradebooks, attendance, and fees. Data is persisted to CSV files.
2. **A Next.js web frontend** — a modern browser-based dashboard ("Atrium") with role-based authentication (Admin, Faculty, Student) that reads and writes JSON data files.

The two components are independent applications with separate data stores; they do not share a database or API.

---

## Features

### C++ Console Application

- **People Management**
  - Add / remove students and faculty
  - List students and faculty in formatted tables
  - Search students by ID, name, roll number, or department

- **Academic Management**
  - Add / remove courses and departments
  - Enroll students in courses (with capacity and duplicate checks)
  - Drop enrollments
  - Assign instructors to courses
  - Assign Heads of Department (HOD)
  - List courses, departments, and enrollments

- **Fees & Grades**
  - Add grade components (name, max score, weight, score) to a gradebook
  - Finalize gradebooks (computes letter grade and GPA points)
  - View gradebook details
  - Mark attendance (Present / Absent / Late / Excused) per enrollment per date
  - View attendance summaries with percentage and 75% threshold warning
  - Add fee charges (Tuition, Lab, Library, Sports, Other)
  - Record payments (Cash, Card, Bank Transfer)
  - View fee statements with balance due and payment history

- **Reports**
  - System summary report (counts of all entities)
  - Detailed listings of all students, faculty, and courses

- **Persistence**
  - Automatic load from `data/` on startup
  - Automatic save to `data/` on exit (CSV format)

### Web Frontend (Atrium)

- **Authentication**
  - Login with PBKDF2-hashed passwords
  - HMAC-signed session tokens stored in an httpOnly cookie
  - Role-based access control (Admin, Faculty, Student)
  - Middleware-protected routes; unauthenticated users are redirected to `/login`

- **Role-based dashboards**
  - **Admin / Faculty**: overview stats (students, faculty, courses, enrollments, departments, low attendance, outstanding fees, pending grades) with quick actions
  - **Student**: personal dashboard showing enrolled courses, CGPA, attendance, gradebooks, and fee account

- **CRUD pages** (role-gated)
  - Students — list, search, add, view details
  - Faculty — list, add, view details
  - Courses — list, search, add, view details, edit, delete
  - Departments — list, add, view details
  - Enrollments — list, add, view details
  - GradeBooks — list, view, add components, enter scores, finalize
  - Attendance — list, view per enrollment, mark records
  - Fees — list, view per student, add charges, record payments

- **REST API** under `frontend/src/app/api/` exposing all data operations

---

## Project Structure

```
UniversityMS/
├── CMakeLists.txt          # CMake build configuration for the C++ app
├── UniversityMS.exe        # Pre-built Windows executable (C++ app)
├── build/                  # Compiled object files (.o) from the C++ build
├── data/                   # CSV data directory for the C++ app (must exist before running)
├── include/                # C++ header files
│   ├── Attendance.h        # Attendance records per enrollment
│   ├── Course.h            # Course entity
│   ├── Department.h        # Department entity
│   ├── Enrollment.h        # Enrollment entity
│   ├── Faculty.h           # Faculty entity (inherits Person)
│   ├── Fees.h              # Fee structure, payments, balance
│   ├── FileManager.h       # CSV serialization/deserialization
│   ├── GradeBook.h         # Grade components, final grade calculation
│   ├── MenuHelper.h        # Console menu/input helpers
│   ├── Person.h            # Base class for Student/Faculty
│   ├── Student.h           # Student entity (inherits Person)
│   ├── University.h        # Central aggregate/controller
│   └── Utils.h             # Validation and string utilities
├── src/                    # C++ source files (one .cpp per header)
│   ├── main.cpp            # Entry point; menu-driven UI
│   └── ...                 # Implementations of each class
├── tests/                  # Empty — no tests are currently present
├── uniLMS protosrc/        # Stub directory — contains only a .gitattributes,
│                           # a placeholder README, and a nested .git/ folder
└── frontend/               # Next.js web application
    ├── package.json        # npm dependencies and scripts
    ├── next.config.ts      # Next.js configuration (default)
    ├── tsconfig.json       # TypeScript configuration
    ├── postcss.config.mjs  # Tailwind CSS PostCSS config
    ├── data/               # JSON data files (students.json, courses.json, users.json, ...)
    ├── scripts/
    │   └── seed-users.ts   # Script to generate demo user password hashes
    └── src/
        ├── middleware.ts   # Route protection / auth redirect
        ├── lib/
        │   ├── auth.ts     # Password hashing, token signing/verification
        │   ├── data.ts     # JSON file read/write helpers
        │   └── types.ts    # TypeScript interfaces mirroring the domain model
        └── app/
            ├── layout.tsx  # Root layout with navigation and logout
            ├── page.tsx    # Dashboard (role-aware)
            ├── login/      # Login page
            ├── students/   # Student list/detail/new pages
            ├── faculty/    # Faculty pages
            ├── courses/    # Course pages
            ├── departments/# Department pages
            ├── enrollments/# Enrollment pages
            ├── gradebooks/ # GradeBook pages
            ├── attendance/ # Attendance pages
            ├── fees/       # Fees pages
            └── api/        # REST API route handlers
```

---

## Technologies Used

### C++ Console Application
- **C++17** (C++ standard)
- **CMake** ≥ 3.14 (build system)
- **Standard Template Library (STL)** — no external libraries
- **CSV** file format for persistence

### Web Frontend
- **Next.js** 15.2 (React framework)
- **React** 19
- **TypeScript** 5.7
- **Tailwind CSS** 4 (via `@tailwindcss/postcss`)
- **Node.js** / **npm** (runtime and package manager)
- **Web Crypto API** (PBKDF2 password hashing, HMAC-SHA256 token signing)
- **JSON** file format for persistence

---

## Requirements

### C++ Console Application
- **CMake** ≥ 3.14
- A **C++17 compiler** (e.g., MSVC, MinGW-w64 g++, or Clang)
- Windows (the code uses `std::system("cls")` for screen clearing on Windows; it also has a POSIX fallback for other platforms)

### Web Frontend
- **Node.js** (version compatible with Next.js 15 — Node 18.18+ or newer recommended)
- **npm** (comes with Node.js)

---

## Installation

### C++ Console Application

1. **Install CMake** from [cmake.org](https://cmake.org/download/) (or via `winget install CMake.CMake`).
2. **Install a C++ compiler**:
   - **Visual Studio Build Tools** (MSVC) — recommended on Windows
   - or **MinGW-w64** (g++)
3. **Clone or copy** the repository to your machine.

### Web Frontend

1. **Install Node.js** from [nodejs.org](https://nodejs.org/) (LTS recommended).
2. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

---

## Building

### C++ Console Application

From the project root:

```bash
cmake -S . -B build
cmake --build build --config Release
```

This produces `UniversityMS.exe` in the `build/` directory (or at the project root depending on your generator). The existing `build/` directory contains object files from a previous build; you can safely delete it and rebuild.

### Web Frontend

From the `frontend/` directory:

```bash
npm run build
```

This creates an optimized production build in `frontend/.next/`.

---

## Running

### C++ Console Application

Run the compiled executable:

```bash
./UniversityMS.exe
```

or, if built into `build/`:

```bash
./build/UniversityMS.exe
```

On startup, the app attempts to load data from the `data/` directory. If no data exists, it starts fresh. On exit, all data is saved back to `data/` as CSV files.

> **Note:** The `data/` directory must already exist in the working directory. The code does not create it automatically (`std::ofstream` will fail to open files in a non-existent directory).

### Web Frontend

**Development mode** (from `frontend/`):

```bash
npm run dev
```

Then open http://localhost:3000 in your browser.

**Production mode** (after `npm run build`):

```bash
npm start
```

Then open http://localhost:3000.

---

## Usage

### C++ Console Application

The application presents a numbered menu. Type the number of the option and press Enter. The main menu offers:

1. **People Management** — add/remove/list/search students and faculty
2. **Academic Management** — add/remove courses and departments, enroll/drop students, assign instructors and HODs, list entities
3. **Fees & Grades** — gradebook components, finalization, attendance, fee charges, payments, statements
4. **Reports** — system summary and detailed listings

Select `0` to go back to the previous menu, and `0` at the main menu to exit (data is saved automatically).

### Web Frontend

1. Open http://localhost:3000 — you will be redirected to `/login`.
2. Sign in with one of the **demo accounts**:

   | Role    | Email      | Password     |
   |---------|------------|--------------|
   | Admin   | `admin`    | `admin123`   |
   | Faculty | `faculty1` | `faculty123` |
   | Student | `student1` | `student123` |
   | Student | `student2` | `student123` |

3. After login you land on the **Dashboard**, which shows role-appropriate stats and quick actions.
4. Use the top navigation to browse Students, Faculty, Courses, Departments, Enrollments, GradeBooks, Attendance, and Fees. Admin users can add/edit/delete records; Faculty can manage gradebooks and attendance; Students can view their own courses, grades, attendance, and fees.
5. Click **Logout** in the top-right to end the session.

---

## Testing

**There are currently no tests in this repository.** The `tests/` directory exists but is empty, and the CMake configuration does not define any test targets. No test framework is installed.

If you add tests in the future, you would need to extend `CMakeLists.txt` with `enable_testing()` and `add_test()` (or use a framework like GoogleTest/Catch2) for the C++ side, and add a test runner (e.g., Jest/Vitest) to the frontend.

---

## Architecture

### C++ Console Application

The C++ application follows a classic object-oriented design:

- **Domain entities** (`Student`, `Faculty`, `Course`, `Department`, `Enrollment`, `GradeBook`, `Attendance`, `Fees`) model the university domain. `Person` is an abstract base class for `Student` and `Faculty`.
- **`University`** is the central aggregate. It owns all entities via `std::unique_ptr` vectors and exposes business operations (enroll, drop, assign, mark attendance, add fees, search, remove, report).
- **`FileManager`** (`fs` namespace) handles CSV serialization/deserialization for every entity type. Each entity is stored in its own CSV file under `data/`.
- **`MenuHelper`** (`menu` namespace) provides console input helpers (validated ints, doubles, dates, forms) and table rendering.
- **`Utils`** (`utils` namespace) provides string/validation utilities (trim, email/phone/date validation, split, join, toUpper).
- **`main.cpp`** wires everything together with a menu-driven UI. On startup it calls `University::loadFromFile()`, and on exit `University::saveToFile()`.

### Web Frontend

The frontend is a **Next.js App Router** application:

- **`src/lib/types.ts`** defines TypeScript interfaces that mirror the C++ domain model.
- **`src/lib/data.ts`** provides async read/write helpers for JSON files in `frontend/data/`. Each entity type has its own JSON file (e.g., `students.json`, `courses.json`, `users.json`).
- **`src/lib/auth.ts`** implements PBKDF2 password hashing and HMAC-SHA256 session token signing/verification.
- **`src/middleware.ts`** protects all routes except `/login` by verifying the session cookie.
- **`src/app/api/**`** contains REST route handlers (GET/POST/PUT/DELETE) that read/write the JSON data files and enforce role-based permissions.
- **`src/app/**`** contains the React pages (client components) that fetch data from the API and render the UI.

### Data Flow

- **C++ app**: Console input → `main.cpp` UI → `University` business logic → in-memory entities → `FileManager` → CSV files in `data/`.
- **Web app**: Browser → React page → `fetch()` → Next.js API route → `lib/data.ts` → JSON files in `frontend/data/`.

The two applications are **not connected** — they each maintain their own independent data store.

---

## Data

### C++ Console Application

- **Location**: `data/` directory (relative to the working directory where the app is run; the directory must already exist)
- **Format**: CSV (comma-separated values) with a header row per file
- **Files** (created on save):
  - `students.csv`
  - `faculty.csv`
  - `courses.csv`
  - `enrollments.csv`
  - `departments.csv`
  - `gradebooks.csv`
  - `attendances.csv`
  - `fees.csv`
- Nested data (e.g., enrolled course codes, grade components, attendance records, payments) is serialized using `;` and `|` delimiters within CSV fields.

### Web Frontend

- **Location**: `frontend/data/`
- **Format**: JSON (pretty-printed)
- **Files**:
  - `students.json`
  - `faculty.json`
  - `courses.json`
  - `enrollments.json`
  - `departments.json`
  - `gradebooks.json`
  - `attendance.json`
  - `fees.json`
  - `users.json` (user accounts with password hashes)
- The `frontend/data/` directory currently contains `students.json`, `courses.json`, and `users.json` with sample data.

---

## Configuration

### C++ Console Application

- **No configuration files or environment variables** are required. The data directory defaults to `data/` (relative to the working directory) and can be overridden via the `saveToFile()` / `loadFromFile()` method arguments, though the CLI does not expose this.

### Web Frontend

- **`AUTH_SECRET`** (optional environment variable): Used to sign session tokens. If not set, a hardcoded development secret is used (`atrium-dev-secret-change-in-production`). **You should set this to a strong random value in production.**
- **Demo users** are seeded in `frontend/data/users.json`. If the file is missing, the login API auto-creates an admin account with email `admin` and password `admin123`.
- The `frontend/scripts/seed-users.ts` script can be used to regenerate password hashes for demo users. Note that **`tsx` is not listed in the project's dependencies**, so you would need to install it (`npm install -D tsx`) before running `npx tsx scripts/seed-users.ts` from the `frontend/` directory. The hashes in `frontend/data/users.json` were generated with this script.

---

## Troubleshooting

### C++ Console Application

- **`cmake` is not recognized** — CMake is not installed or not on your PATH. Install CMake and ensure it is added to PATH.
- **Compiler not found during CMake configure** — Install Visual Studio Build Tools (MSVC) or MinGW-w64, and run CMake from a Developer Command Prompt if using MSVC.
- **Data not loading** — Ensure the `data/` directory exists in the same directory as the executable, or that the app is run from the project root where `data/` is expected.
- **`cls` command not found** — This only happens on non-Windows platforms; the code has a POSIX fallback (`clear`), so this should not occur on Windows.

### Web Frontend

- **`npm install` fails** — Check your Node.js version (18.18+ recommended) and network connectivity.
- **Port 3000 already in use** — Run `npm run dev -- -p 3001` (or another port) to use a different port.
- **Login fails with "Invalid credentials"** — Use the demo accounts listed above, or delete `frontend/data/users.json` and restart the server so the admin account is re-created.
- **Data not persisting** — The app writes JSON files to `frontend/data/`. Ensure the process has write permissions to that directory.
- **`AUTH_SECRET` warning** — In production, set the `AUTH_SECRET` environment variable to a strong random value.

---

## Development

### C++ Console Application

1. **Modify** the domain classes in `include/` and `src/`.
2. **Rebuild**:
   ```bash
   cmake --build build
   ```
   (Re-run `cmake -S . -B build` if you add new source files, since the build uses `file(GLOB ...)`.)
3. **Run** the executable and test your changes.
4. **Add tests** — the `tests/` directory is empty; consider adding a test framework and wiring it into `CMakeLists.txt`.

### Web Frontend

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```
2. **Run the dev server**:
   ```bash
   npm run dev
   ```
3. **Modify** pages in `src/app/`, API routes in `src/app/api/`, or shared logic in `src/lib/`.
4. **Type-check**:
   ```bash
   npx tsc --noEmit
   ```
5. **Build for production**:
   ```bash
   npm run build
   ```

### Contributing

- Follow the existing code style (C++17 with STL; TypeScript/React with the existing component patterns).
- Keep the domain model consistent between the C++ classes and the TypeScript interfaces in `frontend/src/lib/types.ts`.
- Add tests for new functionality (none exist yet — this is a good place to contribute).
- Update this README if you change build steps, add features, or alter the data format.

---

## License

No license file is present in this repository. The project is not currently distributed under any open-source license.