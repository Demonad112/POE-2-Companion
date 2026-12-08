-- Per-day named counters (times are UTC days, YYYY-MM-DD). Holds aggregate counts only, never anything about a visitor:
--   err:_total, err:<kind>:<route>  the error beacon (worker/errBeacon.ts), both from fixed lists
--   pob-link:fetch                  upstream reads by the build-site link proxy (worker/pobLink.ts), for its daily cap
-- Rows older than 30 days are purged by the daily cron.
CREATE TABLE IF NOT EXISTS daily_counts (
  day TEXT NOT NULL,
  name TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, name)
);
