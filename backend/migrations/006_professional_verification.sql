-- Migration 006 (SQLite): professional onboarding and verification.
--
-- The review table is the append-only audit log and the source of truth for a
-- professional's current verification status: status is always the latest
-- review's to_status (or "submitted" for a fresh application). The database
-- triggers that reject UPDATE/DELETE on verification_reviews are installed by
-- the repository after migrations so the multi-statement trigger body is not
-- split by the migration loader.
--
-- Additive only. Applied once and recorded in schema_migrations.

-- The current application for a professional. A rejected applicant keeps the
-- old submission and review rows, and this pointer moves to the new submission.
ALTER TABLE professionals ADD COLUMN active_verification_submission_id TEXT;

CREATE TABLE IF NOT EXISTS verification_submissions (
    id TEXT PRIMARY KEY,
    professional_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    professional_type TEXT NOT NULL,
    regulator TEXT NOT NULL,
    registration_number TEXT NOT NULL,
    category TEXT NOT NULL,
    category_limit_cents BIGINT NOT NULL DEFAULT 0,
    consent_given INTEGER NOT NULL CHECK (consent_given = 1),
    consented_at TEXT NOT NULL,
    submitted_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (professional_type IN (
        'ARCHITECT', 'ENGINEER', 'QUANTITY_SURVEYOR', 'CONTRACTOR',
        'SITE_SUPERVISOR', 'INTERIOR_DESIGNER', 'ELECTRICIAN', 'PLUMBER',
        'OTHER_PROFESSIONAL'
    )),
    CHECK (regulator IN ('NCA', 'EBK', 'BORAQS', 'EPRA', 'NONE'))
);

CREATE TABLE IF NOT EXISTS verification_documents (
    id TEXT PRIMARY KEY,
    submission_id TEXT NOT NULL REFERENCES verification_submissions(id) ON DELETE CASCADE,
    professional_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('ID_DOCUMENT', 'REGISTRATION_CERTIFICATE')),
    file_name TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size_bytes BIGINT NOT NULL,
    storage_name TEXT NOT NULL,
    consent_given INTEGER NOT NULL CHECK (consent_given = 1),
    consented_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS verification_reviews (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    submission_id TEXT NOT NULL REFERENCES verification_submissions(id) ON DELETE CASCADE,
    professional_id TEXT NOT NULL REFERENCES users(id),
    reviewer_id TEXT NOT NULL REFERENCES users(id),
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    regulator_check_reference TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    expires_at TEXT NOT NULL DEFAULT '',
    expires_at_epoch BIGINT NOT NULL DEFAULT 0,
    works_value_limit_cents BIGINT NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    CHECK (to_status IN ('under_review', 'verified', 'rejected')),
    CHECK (to_status <> 'verified' OR (
        regulator_check_reference <> '' AND expires_at <> '' AND expires_at_epoch > 0
    ))
);

CREATE INDEX IF NOT EXISTS idx_verification_submissions_professional
    ON verification_submissions(professional_id);
CREATE INDEX IF NOT EXISTS idx_verification_documents_submission
    ON verification_documents(submission_id);
CREATE INDEX IF NOT EXISTS idx_verification_reviews_submission
    ON verification_reviews(submission_id);
CREATE INDEX IF NOT EXISTS idx_verification_reviews_professional
    ON verification_reviews(professional_id);
CREATE INDEX IF NOT EXISTS idx_verification_reviews_status
    ON verification_reviews(to_status);
CREATE INDEX IF NOT EXISTS idx_professionals_active_verification
    ON professionals(active_verification_submission_id);
