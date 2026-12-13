-- Existing invitation plaintext tokens remain only during a seven-day grace period.
-- Application startup populates token_hash; a future migration must drop token.
ALTER TABLE sessions ADD COLUMN expires_at TEXT;
ALTER TABLE sessions ADD COLUMN revoked_at TEXT;
ALTER TABLE sessions ADD COLUMN ip TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN last_seen_at TEXT;
UPDATE sessions SET expires_at = created_at::timestamp + INTERVAL '30 days' WHERE expires_at IS NULL;
UPDATE sessions SET last_seen_at = created_at WHERE last_seen_at IS NULL;
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
ALTER TABLE invitations ADD COLUMN token_hash TEXT;
ALTER TABLE invitations ADD COLUMN revoked_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS invitations_token_hash_uq ON invitations(token_hash) WHERE token_hash IS NOT NULL;
