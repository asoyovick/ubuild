ALTER TABLE milestones ADD COLUMN amount_cents INTEGER;
ALTER TABLE milestones ADD COLUMN escrow_status TEXT;

CREATE TABLE milestone_certifications (
  id TEXT PRIMARY KEY,
  milestone_id TEXT NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  certifier_id TEXT NOT NULL REFERENCES users(id),
  certification_note TEXT,
  evidence_reference TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE release_instructions (
  id TEXT PRIMARY KEY,
  milestone_id TEXT NOT NULL REFERENCES milestones(id),
  project_id TEXT NOT NULL REFERENCES projects(id),
  amount_cents INTEGER NOT NULL,
  instruction_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'generated',
  sent_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE escrow_ledger_entries (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  reference TEXT,
  created_at TEXT NOT NULL
);
