# Cloudflare follow-ups: preview builds, KV, migration drift, import docs

Topic slug: `cloudflare-followups`. Branch: `claude/cloudflare-followups-<unix ts>`. On approval this file is copied to `docs/plans/cloudflare-followups.md`.

## Context
A read-only environment check left five open items. Game data stays stale and `NINJA_IMPORT_BLOCKED = true` stays, both on purpose. Investigation below was read-only (repo + Cloudflare API, D1 SELECTs, KV key list, Worker observability). Nothing was changed.

## Findings (facts)
- **D1 `poe2-shares`** (`c32f66a9…`): `d1_migrations` = `0001_shares.sql`, `0002_daily_counts.sql` (both 2026-12-08 18:53:09). Tables: `shares`, `share_creates`, `daily_counts`, index `shares_expires_at`. Repo has the same two files. **Match.** Only one D1 database exists; `poe2-shares-preview` does not.
- **wrangler.jsonc**: `preview_urls: false`; `previews.d1_databases[0].database_id` commented out; no `previews.kv_namespaces`. Wrangler 4.169.1.
- **Deployments 2026-12-08**: `d02932ad` 18:50 and `e2f304dc` 18:57 have **no CACHE binding**; `43ba30a0` 19:18 and current `dd50f7ff` 20:07 have `CACHE` bound.
- **/api/pob-link traffic (last 3 days, 7 requests)**: 1× 400 (bad params), 6× 200. `daily_counts` `pob-link:fetch` = 6 for 2026-12-08, so all 6 went upstream. 5 of 6 ran on versions without CACHE (including both 19:18 requests, served by the old version 12 s after deploy). The one request on a CACHE-bound version (19:21:53, `43ba30a0`, BOS, 2.4 s wall) was a miss that wrote KV: key `pob-link:v1:pobbin:_f7tT-Q58NvD`, expiration exactly +30 d (2 592 000 s).
- **Not yet observed in production**: a KV **hit**, a **negative** (404, 10 min) cache write, any request on current version `dd50f7ff`.
- `pobLink.ts` logs nothing on hit/miss, and `cache.put(...).catch(() => undefined)` / `cache.get(...).catch(() => null)` swallow KV errors silently, so observability can only infer hit vs miss from wall time and the D1 counter.
- **Routes**: worker/index.ts handles `/api/err` and `/api/pob-link`; no `/api/character` or `/api/ladder` route.
- **E2E env**: `NEXT_PUBLIC_NINJA_PROXY_BASE: https://proxy.e2e.invalid` in `.github/workflows/ci.yml:69` (with comment) and in CLAUDE.md Gotchas. **Documented.**
- **Doc errors found**: roadmap §2 "Current state" still says the KV binding is "commented out in wrangler.jsonc until the namespace exists" and points to a README heading "To turn on build-site link import" that no longer exists. Roadmap §3 step 1 says apply only `0001`; `0002` (`daily_counts`) is required, or `/api/pob-link` and `/api/err` fail closed with 503.

## Tasks, smallest first

### T1. Docs accuracy (items 3 + 4) — repo only, no production change
Merged items 3 and 4: both are a few lines in the same two docs, and a separate PR for one line is overhead. Say so if you want them split.
- **Item 3 current state:** remote matches repo; the deploy command already runs `d1 migrations apply` on every main build, so drift self-heals. **No script needed.**
- **Item 3 change:** one README line under the migrations paragraph: check for drift with `npx wrangler d1 migrations list poe2-shares --remote --config apps/web/wrangler.jsonc` (lists unapplied migrations; "No migrations to apply" means in sync).
- **Item 4 change:** roadmap §2 "Current state": replace the stale KV/README sentence with: KV `poe2-cache` is pinned as `CACHE`, `NEXT_PUBLIC_NINJA_PROXY_BASE` is set in Workers Builds, link import is live; `/api/character` and `/api/ladder` are not routed. Roadmap §3 step 1: apply `0001` **and** `0002`. README needs no wording change for import (verified accurate).
- **Risk:** none (docs).
- **Production change:** no.

### T2. KV verification + hit/miss logging (item 2) — small code, optional
- **Current state:** binding and write path confirmed in prod (one miss→write). Hit and negative paths unverified live; covered by unit tests in `apps/web/test/pobLinkProxy.test.ts`.
- **Proposed:**
  1. Live check (needs your OK, it is production traffic): `GET /api/pob-link?site=pobbin&id=_f7tT-Q58NvD` twice → expect 200, short wall time, `pob-link:fetch` count unchanged (hit). `GET ?site=pobbin&id=<random nonexistent>` twice within 10 min → first bumps counter by 1, second doesn't (negative cache).
  2. Code: one structured `console.log` per request in `handlePobLink` (`{ pobLink: 'hit' | 'hit-missing' | 'fetch', site, outcome }`, no id or IP) and `console.warn` instead of silent swallow on KV get/put errors. Test asserts no id in logs.
- **Caching change warranted?** No TTL or key change: 30 d hit / 10 min miss / never 429-5xx matches the roadmap and the immutability of ids. Only the logging gap is worth fixing.
- **Risk:** low; log volume bounded by `LINK_LIMIT` and `POB_LINK_DAILY_CAP`.
- **Production change:** Worker code deploy via normal main build; no config/resource change.

### T3. Preview builds (item 1) — largest, production changes
Order is fixed; each ★ step needs its own confirmation.
1. ★ Create D1 `poe2-shares-preview` (MCP `POST /accounts/{id}/d1/database` or `npx wrangler d1 create poe2-shares-preview`).
2. ★ Apply `0001` + `0002` to it. Gotcha: `wrangler d1 migrations apply poe2-shares-preview` may not resolve a DB that only exists under `previews`; check with `--dry-run`/help first. Fallback: run both SQL files via the D1 query API, then insert matching rows into `d1_migrations` so later `migrations apply` doesn't re-run them (files are `IF NOT EXISTS`, so a re-run is harmless anyway).
3. Repo PR: pin `database_id` in `previews.d1_databases`. Merge.
4. Repo PR (separate, after 3 is on main): `"preview_urls": true`; README "Non-production builds" line and roadmap §3 updated. Decide `previews.kv_namespaces`: without it, previews share prod KV `poe2-cache` (content-addressed, harmless) — recommend leaving it shared and documenting it.
5. ★ Workers Builds: enable non-production builds, deploy command `npx wrangler preview --config apps/web/wrangler.jsonc` (confirm `wrangler preview` exists in 4.169.1 first). Previews won't auto-apply migrations; future migrations must be applied to the preview DB too (add to runbook).
- **Risk:** enabling `preview_urls` before the id is pinned points previews at production `DB`. Also: preview versions share rate-limit namespaces and the D1 write budget is per account.
- **Production change:** yes (D1 create, remote migrations, wrangler config, Workers Builds settings).

### Item 5 — no change needed
Documented in CLAUDE.md and ci.yml.

## Execution after approval (T1 only)
1. Branch `claude/cloudflare-followups-<ts>` from main.
2. Edit `README.md` (drift line), `docs/cloudflare-roadmap.md` (§2 current state, §3 step 1).
3. Add `docs/plans/cloudflare-followups.md` (this plan) and `docs/plans/cloudflare-followups-handoff.md` (done; remaining T2→T3 in order; exact commands; gotchas above; Cloudflare state: one D1, migrations 0001–0002, one KV key, current version `dd50f7ff`, preview_urls false).
4. Verify: `npm ci`, `npm run check`, `npm run build -w @poe2/web`, `npx wrangler deploy --dry-run --config apps/web/wrangler.jsonc`.
5. One commit, push, draft PR, mark ready, merge when CI (`check`, `e2e` shards) is green; never on red.
6. Confirm handoff file on `main`; report PR link, CI result, next task (T2).
