# Timetable generation

Atrium can record and generate a weekly schedule, manage faculty availability, assign classrooms, and show schedules scoped to the signed-in user. Administrators generate schedules or remove assignments. Faculty manage their own availability and see the courses assigned to them; students see the courses in which they are actively enrolled.

## Architecture

- Timetable slots and faculty availability are stored together in `frontend/data/timetable.json`, using the application's existing atomic temporary-file/rename persistence pattern.
- Course instructor assignments, faculty records, and active enrollments remain in the existing JSON data files.
- The generator schedules one weekly meeting for each selected course. It searches the chosen days and time window at the configured interval and only places a class inside a matching instructor availability window.
- A placement is rejected if it overlaps another slot for the same instructor, classroom, or active student. Adjacent sessions are allowed; intervals are interpreted as start-inclusive and end-exclusive.
- New enrollments and reactivations are checked against saved slots so students are not enrolled into a timetable conflict.
- Course instructor changes and course/faculty deletion are blocked while affected schedule slots exist. Availability edits/deletions are blocked if they would make a scheduled class fall outside the instructor's declared availability.
- Room names are administrator-supplied identifiers. There is no separate classroom inventory in the current project.

## Use

1. Sign in as faculty and open **Timetable → Manage timetable** to add one or more weekly availability windows.
2. Sign in as admin, open the same page, and select courses, room identifiers, meeting days, the scheduling window, meeting duration, and search interval.
3. Generate the schedule. The server validates current course instructors, availability, room assignments, and active enrollments before saving any new slots.
4. Admins can remove slots from the management page. Faculty and students open **Timetable** to see their scoped weekly views.

The generator accepts up to 20 courses and 12 rooms per request. A course already having any slot must be cleared before generating it again. Administrators can add one slot directly through `POST /api/timetable/slots` when they need a specific placement; the same validation rules apply.

## API access

- `GET /api/timetable/slots`: Admin receives all slots, Faculty receives their own, and Students receive slots for their active enrollments.
- `POST /api/timetable/slots` and `POST /api/timetable/generate`: Admin only.
- `DELETE /api/timetable/slots/{slotId}`: Admin only.
- `GET/POST /api/timetable/availability`: Admin sees/manages all faculty; Faculty sees/manages their own.
- `PUT/DELETE /api/timetable/availability/{availabilityId}`: Admin or the owning faculty member.

All API handlers resolve the signed-in account from the server-side user records; role and ownership checks are not delegated to the browser.

## Persistence and limitations

No database migration or new runtime dependency is needed. The timetable uses Atrium's existing JSON store, so its availability and schedules are separate from the C++ CSV data. As with the existing JSON architecture, file updates are not a transactional multi-instance database; use a single application instance and back up the data files. For an institution-scale deployment, shared relational persistence and transactional schedule allocation should precede horizontal scaling.

## Tests

From `frontend/`, run:

```powershell
npm test -- src/lib/timetable.test.ts
npm run typecheck
```

Tests cover interval boundaries, instructor/classroom/student/course conflicts, availability coverage and overlap, successful generation, and unsatisfiable schedules.
