-- Aster Interactions D1 Schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS interaction_counters (
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('like', 'view')),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (target_type, target_id, kind)
);

CREATE TABLE IF NOT EXISTS like_rate_limits (
  day_key TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  target_key TEXT NOT NULL,
  clicks INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (day_key, ip_hash, target_key)
);

CREATE INDEX IF NOT EXISTS like_rate_limits_day_idx
  ON like_rate_limits (day_key);
