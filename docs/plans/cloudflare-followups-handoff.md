# Handoff: Cloudflare follow-ups

Plan: `docs/plans/cloudflare-followups.md`. State as of 2026-12-08.

## Done (T1, docs only)
- README "Build and deploy": migration drift check command.
- Roadmap §2 "Current state": link import is live (KV pinned, build variable set); `/api/character` and `/api/ladder` not routed; `NINJA_IMPORT_BLOCKED` stays `true`. Removed the stale "KV commented out" sentence and the dead README heading reference.
- Roadmap §3 step 1: preview D1 needs `0001` and `0002`.
- Verified, no change: remote `poe2-shares` migrations match the repo (item 3); E2E `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` is in `CLAUDE.md` and `.github/workflows/ci.yml` (item 5).

## Done (T2, PR #11)
- `apps/web/worker/pobLink.ts`: one `console.log({ pobLink: 'hit' | 'hit-missing' | 'fetch', site, outcome })` per request; `console.warn` on KV get/put failure. Tests in `apps/web/test/pobLinkProxy.test.ts`.
- Observability (2026-12-08 20:41 UTC, last 24 h): no `pobLink` lines yet, so hit vs fetch is still unmeasured. Re-query once there is traffic.
- Not recorded: the live KV hit / negative-cache check (curl a known and an unknown pobbin id, compare `pob-link:fetch`). It sends production traffic, so ask first.

## Remaining, in order

### T3. Preview builds (roadmap §3). Each ★ is a production change: confirm separately.
1. ★ Done 2026-12-08: `poe2-shares-preview` created, id `0bd40ae9-c772-4d4b-ab52-3bbcb4710696`.
2. ★ Done 2026-12-08: `0001` and `0002` applied via the D1 query API, with matching `d1_migrations` rows (wrangler's schema). `d1 migrations apply` can't be used: wrangler 4.169.1 resolves names only from top-level `d1_databases`, never `previews`, and fails with "Couldn't find a D1 DB". Tables `shares`, `share_creates`, `daily_counts`, index `shares_expires_at` verified.
3. PR: pin `previews.d1_databases[0].database_id`. In progress (this PR).
4. PR (only after 3 is on `main`): `"preview_urls": true`; update README "Non-production builds" and roadmap §3. Previews keep sharing prod KV `poe2-cache` (content-addressed; document it).
5. ★ Workers Builds: enable non-production builds, deploy command `npx wrangler preview --config apps/web/wrangler.jsonc` (exists in wrangler 4.169.1, open beta).

## Gotchas
- Never set `preview_urls: true` before the preview D1 id is pinned on `main`: previews would write production shares.
- Previews won't apply migrations; every future migration must also be applied to `poe2-shares-preview` by hand.
- Previews share the rate-limit namespaces (2001-2003) and the per-account D1 write budget with production.
- A deploy takes ~10 s to reach all colos: requests right after a deploy can still run the old version (seen 2026-12-08 at 19:18).
- Keep each Cloudflare MCP call under 60 s. Worker logs: `POST /accounts/{id}/workers/observability/telemetry/query`, filter `$metadata.url includes /api/pob-link`; `$workers.scriptVersion.id` gives the version.

## Cloudflare state (2026-12-08)
| Resource | State |
|---|---|
| Worker `poe2-companion` | current version `dd50f7ff` (bindings ASSETS, CACHE, DB, 3 ratelimits, 3 caps); `preview_urls` false |
| D1 `poe2-shares` `c32f66a9-…` | migrations 0001, 0002 applied 18:53:09; `pob-link:fetch` = 6 on 2026-12-08 |
| D1 `poe2-shares-preview` `0bd40ae9-…` | created 20:42; migrations 0001, 0002 applied 20:46 (by query API) |
| KV `poe2-cache` `25370931…` | 1 key `pob-link:v1:pobbin:_f7tT-Q58NvD`, TTL 30 d; no hit or negative entry observed yet |
| Workers Builds | non-production builds off |
