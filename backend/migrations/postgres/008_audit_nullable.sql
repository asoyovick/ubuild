-- Permit pre-authentication events to have no actor or project.
ALTER TABLE audit_entries ALTER COLUMN project_id DROP NOT NULL;
ALTER TABLE audit_entries ALTER COLUMN user_id DROP NOT NULL;
