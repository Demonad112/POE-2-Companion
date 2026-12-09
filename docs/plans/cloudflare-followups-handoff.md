# Handoff: Cloudflare follow-ups

Plan: `docs/plans/cloudflare-followups.md`. State as of 2026-12-09.

## Done (T1, docs only)
- README "Build and deploy": migration drift check command.
- Roadmap §2 "Current state": link import is live (KV pinned, build variable set); `/api/character` and `/api/ladder` not routed; `NINJA_IMPORT_BLOCKED` stays `true`. Removed the stale "KV commented out" sentence and the dead README heading reference.
- Roadmap §3 step 1: preview D1 needs `0001` and `0002`.
- Verified, no change: remote `poe2-shares` migrations match the repo (item 3); E2E `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` is in `CLAUDE.md` and `.github/workflows/ci.yml` (item 5).

## Done (T2, PR #11)
- `apps/web/worker/pobLink.ts`: one `console.log({ pobLink: 'hit' | 'hit-missing' | 'fetch', site, outcome })` per request; `console.warn` on KV get/put failure. Tests in `apps/web/test/pobLinkProxy.test.ts`.
- Observability: no `pobLink` lines as of 2026-12-08 20:41 UTC or 2026-12-09 02:30 UTC (last 3 days: the same 7 requests, last at 2026-12-08 19:21, all on versions before T2). Hit vs fetch is still unmeasured; re-query once there is traffic.
- Not recorded: the live KV hit / negative-cache check (curl a known and an unknown pobbin id, compare `pob-link:fetch`). It sends production traffic, so ask first.

## Remaining, in order

### T3. Preview builds (roadmap §3). Each ★ is a production change: confirm separately.
1. ★ Done 2026-12-08: `poe2-shares-preview` created, id `0bd40ae9-c772-4d4b-ab52-3bbcb4710696`.
2. ★ Done 2026-12-08: `0001` and `0002` applied via the D1 query API, with matching `d1_migrations` rows (wrangler's schema). `d1 migrations apply` can't be used: wrangler 4.169.1 resolves names only from top-level `d1_databases`, never `previews`, and fails with "Couldn't find a D1 DB". Tables `shares`, `share_creates`, `daily_counts`, index `shares_expires_at` verified.
3. Done: PR #12 pinned `previews.d1_databases[0].database_id`; `wrangler deploy --dry-run` still shows `env.DB (poe2-shares)` and unchanged prod bindings.
4. Done (PR B): `"preview_urls": true`; README "Non-production builds" line and preview-migration rule; roadmap §3 current state. Correction found on the way: Previews inherit **no** bindings or vars from the top level (Cloudflare docs, Previews > Configuration), so the old plan's "previews share prod KV" was wrong; with only D1 in `previews`, a Preview would have run with no rate limiters and the code's default caps (5000/10000/5000). `previews` now also has rate limiters on namespaces 3001-3003, caps 500/500/200 (worst case ~2.7k D1 rows a day) and observability. `CACHE` is left out on purpose so a branch can't write production KV. Crons don't run for Previews.
5. ★ Done 2026-12-09: `PATCH /accounts/{id}/builds/workers/515e3760beb8433b8eb69c7b35964333` set `previews_enabled: true` and `previews_base_config`: build `npm run build -w @poe2/web` (the old default `npm ci && …` installed twice), deploy `npx wrangler preview --config apps/web/wrangler.jsonc`, variables `NODE_VERSION=22`, `NEXT_PUBLIC_SHARE_API_BASE=/`, `NEXT_PUBLIC_SITE_URL=https://poe2-companion.demonad.workers.dev`. `NEXT_PUBLIC_NINJA_PROXY_BASE` is unset on purpose (the production value would make Previews call production `/api/pob-link` cross-origin), so link import is off in Previews; paste works. Dashboard equivalent: Workers & Pages > poe2-companion > Settings > Build > Branch control.
   - Verified with throwaway branch `claude/preview-smoke-test` (build `04bcb7c7`): `wrangler preview` deployed; the only missing-binding warning is `CACHE` (intended); Preview URL `https://claude-preview-smoke-test-poe2-companion.demonad.workers.dev` served 200; `POST /api/shares` returned 201 and the row was in `poe2-shares-preview`, not `poe2-shares` (row and `share_creates` cleaned up afterwards).
   - `wrangler preview` doesn't print a bindings table like `deploy` does; check isolation by querying the preview D1, not the build log.
   - Preview URL pattern: `https://<branch, slugified>-poe2-companion.demonad.workers.dev`. Each branch gets one Preview with `auto_delete: true`, so deleting the branch removes it.

T3 is complete.

## Gotchas
- Never `wrangler versions upload` a test build: with `preview_urls: true` its version URL runs with the production bindings. Branch testing goes through `wrangler preview` only.
- Previews inherit nothing from the top level: any new binding or var the Worker reads must be added to `previews` too.
- Previews won't apply migrations; every future migration must also be applied to `poe2-shares-preview` by hand.
- Previews use rate-limit namespaces 3001-3003 (production 2001-2003) but share the per-account D1 write budget (free plan: 100k rows a day) with production.
- A deploy takes ~10 s to reach all colos: requests right after a deploy can still run the old version (seen 2026-12-08 at 19:18).
- Keep each Cloudflare MCP call under 60 s. Worker logs: `POST /accounts/{id}/workers/observability/telemetry/query`, filter `$metadata.url includes /api/pob-link`; `$workers.scriptVersion.id` gives the version.

## Cloudflare state (2026-12-09)
| Resource | State |
|---|---|
| Worker `poe2-companion` | `preview_urls` true (PR #13, build `2bafd59f`); production bindings ASSETS, CACHE, DB, 3 ratelimits, 3 caps unchanged |
| D1 `poe2-shares` `c32f66a9-…` | migrations 0001, 0002 applied 18:53:09; `pob-link:fetch` = 6 on 2026-12-08 |
| D1 `poe2-shares-preview` `0bd40ae9-…` | created 20:42; migrations 0001, 0002 applied 20:46 (by query API); empty after the smoke test |
| KV `poe2-cache` `25370931…` | 1 key `pob-link:v1:pobbin:_f7tT-Q58NvD`, TTL 30 d; no hit or negative entry observed yet |
| Workers Builds | non-production builds on (`previews_enabled: true`) since 2026-12-09; settings in T3 step 5 |
