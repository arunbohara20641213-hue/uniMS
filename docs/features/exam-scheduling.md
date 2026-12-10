# Examination scheduling

Atrium provides a shared exam calendar for students and faculty, and an admin
management page for scheduling and maintaining examinations. Each exam is
associated with an existing course and includes its date, start/end time, room,
invigilators, and an optional announcement.

## Access and behavior

- **Admin:** can view all exams, create exams, edit exam details, and remove
  exams.
- **Student:** can view exams for courses in which they have an active
  enrollment.
- **Faculty:** can view exams for courses they teach or when assigned as an
  invigilator.
- Create and update requests validate the course, date/time range, room,
  invigilator records, and conflicts before saving.
- Conflicts include an existing exam for the same course, overlapping room or
  invigilator assignments, and students with active enrollments in both courses.
  Adjacent exams (one ending when another begins) do not overlap.
- Exam visibility and writes are authorized on the server using the current
  signed-in account; the UI is not treated as an authorization boundary.

## Storage and setup

Exams use the Atrium JSON persistence layer in `frontend/data/exams.json`. The
file is created on first write; no SQL migration or additional configuration is
required. Existing course, faculty, enrollment, and user records supply
validation and visibility information.

As with the rest of the JSON store, this file-based read/modify/write flow is
intended for local development and demos, not concurrent multi-instance
production deployments. Keep normal data backups and use the application's
existing authentication configuration.

## Pages and API

- `/exams` displays the role-scoped examination calendar and announcements.
- `/exams/manage` provides admin exam creation, editing, and deletion.
- `GET /api/exams` returns exams visible to the authenticated user;
  `POST /api/exams` creates an exam for admins.
- `PUT /api/exams/[examId]` and `DELETE /api/exams/[examId]` update and delete
  exams for admins.

API validation failures return a client error with a message. Unauthorized
requests are rejected; writes are not inferred from client-provided roles.

## Tests

Run the focused frontend test suite and checks from `frontend/`:

```bash
npm test
npm run typecheck
npm run build
```

Tests cover valid and impossible dates, time ranges, overlap boundaries,
course/room/invigilator/student conflicts, dropped enrollments, missing
invigilators, and excluding an exam while validating its own update.
