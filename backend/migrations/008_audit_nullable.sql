-- Allow security events before authentication or project resolution. Recreate
-- the SQLite table because ALTER COLUMN DROP NOT NULL is not portable here.
PRAGMA foreign_keys = OFF;
CREATE TABLE audit_entries_new (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL
);
INSERT INTO audit_entries_new(id,project_id,user_id,action,details,created_at)
  SELECT id,project_id,user_id,action,details,created_at FROM audit_entries;
DROP TABLE audit_entries;
ALTER TABLE audit_entries_new RENAME TO audit_entries;
PRAGMA foreign_keys = ON;
