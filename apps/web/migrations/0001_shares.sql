-- Short share links (worker/shares.ts). Times are epoch milliseconds.
CREATE TABLE IF NOT EXISTS shares (
  id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS shares_expires_at ON shares (expires_at);

-- Global daily create cap: one row per UTC day.
CREATE TABLE IF NOT EXISTS share_creates (
  day TEXT PRIMARY KEY,
  n INTEGER NOT NULL
);
