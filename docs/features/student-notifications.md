# Student notifications

Atrium stores one notification record per recipient. Students can review their
notification history and mark items read or unread. The notification center
includes administrator announcements, faculty course updates, attendance
absence alerts, fee due reminders, and exam reminders.

## Notification sources and audience

- **Admin announcements:** may target all student records or a course's active
  enrollments.
- **Faculty announcements:** must target an assigned course and are sent only
  to its active enrollments. Faculty identity and course assignment are
  validated on the server.
- **Attendance:** an absence notification is generated when an absence is
  recorded or an attendance status changes to absent.
- **Fees:** creating an invoice with a valid due date and outstanding balance
  sends a reminder to the billed student.
- **Exam reminders:** admins and assigned faculty can send a course-scoped
  reminder with an event date. The examination scheduler is a separate,
  independently based feature branch, so this implementation does not read its
  exam file automatically.

Recipients are derived from saved student/enrollment/fee records; request
bodies cannot choose notification recipients. Students can only list and update
their own notifications. Read state is stored per student and notification.

## Storage and setup

Notifications use the existing Atrium JSON persistence helpers and are stored
in `frontend/data/notifications.json` after the first notification is created.
No new environment variables, database migration, or package dependency is
required.

The JSON file store is appropriate for local development and demos, but
read/modify/write operations are not transactional across concurrent instances.
Keep backups and avoid using this persistence setup for multi-instance
production deployments.

## Pages and API

- `/notifications` is the student notification center.
- `/notifications/manage` allows administrators and faculty to create
  announcements and exam reminders.
- `GET /api/notifications` returns the signed-in student's records.
- `POST /api/notifications` creates an admin/faculty announcement or exam
  reminder with server-derived recipients.
- `PATCH /api/notifications/[notificationId]` updates the signed-in student's
  read state and returns not-found for records belonging to another student.

The endpoints resolve the current account from the signed session and stored
user record. Notification responses are marked `private, no-store`.

## Tests

From `frontend/`, run:

```bash
npm test
npm run typecheck
npm run build
```

Tests cover audience resolution, role and recipient checks, unread history,
read-state updates, invalid exam dates, absence events, and fee reminders.
