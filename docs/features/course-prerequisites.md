# Course prerequisite management

Administrators can configure prerequisites while creating a course or from its
course detail page. Prerequisite course codes are validated against the
catalog; self-dependencies and dependency cycles are rejected. Existing course
records without prerequisite fields continue to behave as courses with no
requirements.

## Rules and enrollment eligibility

- **All:** every configured prerequisite must have a matching enrollment for
  the student with `EnrollmentStatus.Completed`.
- **Any:** at least one configured prerequisite must have a matching completed
  enrollment.
- Active or dropped courses do not satisfy a prerequisite. Client-provided
  completion lists are ignored.
- The enrollment API checks saved enrollment records on the server before
  creating a new registration. Ineligible requests return HTTP 409 with the
  missing course codes and selected rule; the enrollment form displays that
  explanation.
- The current system only creates new enrollments through the admin
  registration flow, so the same server-side rule protects the existing
  enrollment workflow regardless of the caller.

Prerequisites are stored as optional `prerequisites: string[]` and
`prerequisiteRule: "all" | "any"` properties on existing course JSON objects.
`all` is the default when the rule is omitted. Course removal may leave
historical prerequisite codes; the UI identifies any unavailable course record
instead of linking to it.

## Access and setup

- Admins can add/edit requirements from `/courses/[code]` and configure them
  during `/courses/new`.
- Course detail pages show prerequisite course links and the selected rule.
- No extra configuration, package, or database migration is required.
- As elsewhere in Atrium, JSON read/modify/write persistence is for local
  development and demos, not concurrent multi-instance production use.

## Tests

Run from `frontend/`:

```bash
npm test
npm run typecheck
npm run build
```

Tests cover all/any eligibility, completed versus dropped records, other
students' records, missing/self/duplicate prerequisites, cycle prevention, and
server-side enrollment rejection despite client-supplied completion claims.
