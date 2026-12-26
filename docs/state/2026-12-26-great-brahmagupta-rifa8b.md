# Cloudflare audit fixes

- **Done:** Cloudflare audit fixes | `claude/great-brahmagupta-rifa8b` | share cap 15000 → 5000, over-cap requests write no D1 row, burst limits count an IPv6 /64 as one client, no invocation logs or query strings, one `Cache-Control` on the engine manifest.
- **Now:** Workers Logs keep only the Worker's own lines, so invocation logs (request paths and IPs) are no longer stored.
- **Open:** close item 14 (launch-week caps): lowered so all caps maxed fit the free plan's D1 writes; finishes My steps 3.
- **My steps:** turn on 2FA; require `ci-gate` on `main`; decide on Cloudflare Access for version and preview URLs.
