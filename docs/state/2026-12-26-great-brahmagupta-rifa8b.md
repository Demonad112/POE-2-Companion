# Cloudflare audit fixes

- **Done:** Cloudflare audit fixes | `claude/great-brahmagupta-rifa8b` | share cap 15000 → 5000, over-cap requests write no D1 row, burst limits count an IPv6 /64 as one client, no invocation logs or query strings, one `Cache-Control` on the engine manifest.
- **Now:** Workers Logs keep only the Worker's own lines, so request paths and IPs are no longer stored.
- **Open:** close #14 (launch-week caps).
- **My steps:** turn on 2FA; require `ci-gate` on `main`; decide on Cloudflare Access for version and preview URLs.
