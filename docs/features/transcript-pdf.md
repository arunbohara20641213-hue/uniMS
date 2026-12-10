# Transcript and PDF generation

Atrium generates a student transcript from the existing enrollment, course,
and gradebook JSON records. Students can view and download their own transcript.
Administrators can select a student and download that student's transcript.
Faculty do not have transcript access.

## Academic record rules

- An enrollment appears in its term, based on the calendar season of its
  enrollment date (January-May: Spring; June-July: Summer; August-December:
  Fall). This is an explicit display grouping because the current enrollment
  model does not store a term identifier.
- Only finalized gradebooks with a valid stored final letter grade, percentage,
  and GPA points contribute a grade or GPA. The stored percentage-to-GPA and
  GPA-to-letter values must agree with the shared gradebook rules.
- Term and cumulative GPA are weighted by the course credit value. Dropped
  enrollments and unfinalized gradebooks do not contribute GPA or earned credits.
- Missing course records, duplicate gradebooks, and invalid finalized grades
  are marked for review and excluded from GPA. The page displays the review
  count.
- Student `cgpa` and enrollment `grade` fields are not used as calculation
  inputs; finalized gradebook records remain the source of truth.

## Access and endpoints

- `/transcript` shows the authenticated student's transcript. Administrators
  can choose a student from the list.
- `GET /api/transcripts/[studentId]` returns the authorized transcript JSON.
- `GET /api/transcripts/[studentId]/pdf` returns a downloadable PDF with
  `Cache-Control: private, no-store`.
- An authenticated student can access only the student record linked to their
  account. Administrators may access any student's transcript. Other roles,
  unauthenticated requests, and missing records are rejected server-side.

The PDF is generated on the server using a small built-in PDF writer; no
additional runtime dependency or database migration is required. Existing
`frontend/data/*.json` files remain the Atrium data store.

## Testing

Run the frontend checks from `frontend/`:

```bash
npm test
npm run typecheck
npm run build
```

Tests cover credit-weighted term/cumulative GPA, excluded and malformed
academic records, empty histories, PDF output and escaping, and transcript
authorization.
