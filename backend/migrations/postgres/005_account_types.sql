-- Migration 005 (PostgreSQL): account types and separate owner/professional profiles.
-- Additive only and idempotent. Preserves existing users and sessions.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'account_type'
    ) THEN
        ALTER TABLE users ADD COLUMN account_type TEXT;
    END IF;
END $$;

-- Backfill account type from legacy profile_role where possible.
UPDATE users
SET account_type = CASE
    WHEN account_type IS NOT NULL AND account_type <> '' THEN account_type
    WHEN profile_role = 'OWNER' THEN 'PROJECT_OWNER'
    WHEN profile_role IN ('ARCHITECT','ENGINEER','QUANTITY_SURVEYOR','SITE_SUPERVISOR','CONTRACTOR','SUPPLIER','COORDINATOR','INTERIOR_DESIGNER','ELECTRICIAN','PLUMBER') THEN 'PROFESSIONAL'
    WHEN profile_role IS NULL OR profile_role = '' THEN 'PROJECT_OWNER'
    ELSE 'PROFESSIONAL'
END;

UPDATE users SET account_type = 'PROJECT_OWNER' WHERE account_type IS NULL OR account_type = '';

CREATE TABLE IF NOT EXISTS owner_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    phone TEXT NOT NULL DEFAULT '',
    company_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- Ensure every project owner account has a profile record.
INSERT INTO owner_profiles (user_id, phone, company_name, created_at, updated_at)
SELECT id, '', '', created_at, created_at
FROM users
WHERE account_type = 'PROJECT_OWNER'
ON CONFLICT (user_id) DO NOTHING;

-- Ensure every professional account has a professionals row.
INSERT INTO professionals (user_id, headline, disciplines, qualifications, years_experience, location, availability, verified, created_at, updated_at, project_role)
SELECT id, '', '', '', 0, '', 'AVAILABLE', 0, created_at, created_at,
       CASE
         WHEN profile_role IN ('ARCHITECT','ENGINEER','QUANTITY_SURVEYOR','SITE_SUPERVISOR','CONTRACTOR','SUPPLIER','COORDINATOR','INTERIOR_DESIGNER','ELECTRICIAN','PLUMBER') THEN profile_role
         ELSE 'CONTRACTOR'
       END
FROM users
WHERE account_type = 'PROFESSIONAL'
ON CONFLICT (user_id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_users_account_type ON users(account_type);
