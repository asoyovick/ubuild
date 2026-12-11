# Professional onboarding and verification

This slice adds the professional onboarding and regulator verification flow to
the UBuild marketplace. A professional account can now apply to be verified, a
verification staff member reviews the application against the regulator
register, and only verified professionals appear to clients.

The design keeps the **verification review log** as the append-only source of
truth. The current status is derived from the latest review, never written by a
user or by a timer.

## State machine

```
submitted ──► under_review ──► verified ──► expiring_soon ──► expired
     │             │
     └─────────────┴──► rejected
```

- `submitted` — a fresh application with no reviews yet.
- `under_review` — staff have started reviewing (`START_REVIEW`).
- `verified` — staff approved (`VERIFY`) after checking the regulator register.
- `expiring_soon` — computed when a verified licence enters the 30-day warning
  window before its recorded expiry.
- `expired` — computed when the recorded licence expiry has passed.
- `rejected` — staff rejected the application with a reason (`REJECT`).

`expiring_soon` and `expired` are **derived**, not stored. A rejected or expired
professional can resubmit; the new application is a new
`verification_submissions` row and the previous application and its reviews
remain intact.

## Data

| Table | Purpose |
| --- | --- |
| `verification_submissions` | One application: professional type, regulator, registration number, category, consent, timestamps |
| `verification_documents` | Private identity and registration-certificate metadata; `storage_name` is never serialized |
| `verification_reviews` | Append-only audit log: reviewer, `from_status` → `to_status`, regulator-check reference, note, expiry, works-value limit, timestamp |

`professionals.active_verification_submission_id` points at the current
application. The legacy `professionals.verified` boolean is kept aligned for
older read paths but is **not** the authoritative listing filter.

Append-only triggers that reject `UPDATE`/`DELETE` on `verification_reviews` are
installed by `repository.Open` after migrations (the migration loader splits on
semicolons, so the trigger bodies live in code).

## Regulator mapping

| Professional category | Regulator |
| --- | --- |
| `CONTRACTOR` | NCA |
| `ENGINEER` | EBK |
| `ARCHITECT`, `QUANTITY_SURVEYOR` | BORAQS |
| `ELECTRICIAN` | EPRA |
| other categories | NONE |

## Works-value limits

A verified NCA professional records a works-value limit at verification. Project
recommendations and engagement creation reject a project whose budget exceeds
that limit. The official NCA fee bands are **not** hardcoded because the
reference schedule could not be retrieved; staff enter the limit from the
regulator check.

TODO: replace manual works-value entry with the official NCA fee bands when the
schedule is available.

## API

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/professionals/me/verification` | Professional | Own application, review history and private document metadata |
| POST | `/api/professionals/me/verification` | Professional | Submit an application (consent required) |
| POST | `/api/professionals/me/verification/documents` | Professional | Upload a private ID/certificate (consent required at upload) |
| GET | `/api/professionals/me/verification/documents/{documentId}/download` | Owner | Download own private document |
| GET | `/api/staff/verifications` | Staff | Applications waiting for review |
| GET | `/api/staff/verifications/{submissionId}` | Staff | One application with documents and history |
| POST | `/api/staff/verifications/{submissionId}/review` | Staff | Record `START_REVIEW`, `VERIFY` or `REJECT` |
| GET | `/api/staff/verifications/{submissionId}/documents/{documentId}/download` | Staff | Download a private document for review |

The public professional directory (`GET /api/professionals`), profile
(`GET /api/professionals/{professionalId}`), recommendations and invitations
only include **currently verified** professionals (including `expiring_soon`).
Public professional records include only the verification outcome — status,
category, regulator and expiry — never the registration number, document names
or files.

## Staff provisioning

Staff accounts cannot be created by public registration. Promote an existing
account locally:

```sh
cd backend
go run ./cmd/promote-staff -email person@example.com
```

The command sets `users.account_type = 'STAFF'` for that email. Staff see the
verification queue at `/staff/verifications`.

## Tests

The eight invariants are exercised in
`backend/internal/handler/verification_test.go`:

1. Only verified professionals appear in find/search/recommendations/invitations.
2. A professional cannot set their own status; only staff with a regulator-check reference can.
3. A verified licence lapses automatically at its recorded expiry.
4. Every status change is an append-only, non-editable audit row.
5. No timeout auto-approval; unanswered applications stay `submitted`/`under_review`.
6. Registration numbers and identity documents never appear in public responses.
7. Consent is required at submission and at each upload, enforced by the schema too.
8. Matching and engagement creation respect the recorded works-value limit.
