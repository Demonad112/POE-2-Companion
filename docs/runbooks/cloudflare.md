# Cloudflare Runbook

Bindings and variables last verified on `main` @ `c6fe52c` (2026-12-18); engine row, §1 and the logging line checked against `65fe86c` (2026-12-21).

## Current Cloudflare State

| Resource | State |
|---|---|
| Worker `poe2-companion` | Static assets + Worker API on Workers Builds from `main`; `preview_urls: true` (PR #13). Production bindings: `ASSETS`, `CACHE`, `DB`, 3 rate limiters (namespaces 2001–2003), 3 daily caps. |
| D1 `poe2-shares` (`c32f66a9-…`) | Migrations `0001_shares.sql`, `0002_daily_counts.sql` applied; auto-applied before `wrangler deploy` on `main`. |
| D1 `poe2-shares-preview` (`0bd40ae9-…`) | Migrations `0001`, `0002` applied manually via D1 query API. Previews **do not** auto-apply migrations. |
| KV `poe2-cache` (`25370931…`) | Bound as `CACHE` in production only (omitted from `previews` so branches cannot write prod KV). |
| Workers Builds (previews) | Non-production builds on (`previews_enabled: true`). Build: `npm run build -w @poe2/web`, deploy: `npx wrangler preview --config apps/web/wrangler.jsonc`. Preview URL: `https://<branch-slug>-poe2-companion.demonad.workers.dev` (`auto_delete: true`). |
| Build-site link import (`/api/pob-link`) | **Live in production** (`NEXT_PUBLIC_NINJA_PROXY_BASE` set in Workers Builds). Unset in Previews so branches never call prod cross-origin. |
| poe.ninja endpoints (`/api/character`, `/api/ladder`) | **Not routed.** `NINJA_IMPORT_BLOCKED = true` stays on in `apps/web/src/lib/proxy.ts`. |
| Browser PoB engine | **Live.** `apps/web/pob-calc.lock.json` pins `pob-calc-v0.28.1-1` (`60e8e7c`) from this repo (`packages/pob-calc`). |

## 1. Bump & Pin the Browser PoB Engine

The browser PoB engine now lives in-repo at `packages/pob-calc` (`@poe2/pob-calc`; moved from `Demonad112/disco-pob-calc`). CI workflow `.github/workflows/pob-calc-build.yml` builds and tests it, and pushing a `pob-calc-vX.Y.Z-N` tag triggers `.github/workflows/pob-calc-release.yml` to publish the release tarball + `.sha256`.

### Bump procedure
This is the release half. Regenerate the data and oracles first: [PoB upgrade](pob-upgrade.md).

1. **Update PoB2 pin & publish release:** update `vendor/pob2/PIN.json`, use `sha256: null` on the upgrade branch while the matching browser release is pending, and verify `pob-calc` CI is green. Tag the reviewed commit `pob-calc-vX.Y.Z-N` (it must match `PIN.json` `manifestVersion`) and wait for GitHub to publish the assets.
2. **Pin in web app:** run `node apps/web/scripts/fetch-pob-calc.mjs --update pob-calc-vX.Y.Z-N <full PoB2 commit>` (writes the release and data pin into `apps/web/pob-calc.lock.json`).
3. **Verify locally:**
   - `npm run build -w @poe2/web` prints `fetch-pob-calc: PoB X.Y.Z @ <sha> -> public/pob-calc/<16 hex>/`.
   - `npx playwright test e2e/pob-engine-browser.spec.ts --project desktop --trace off` passes (not skipped).
   - Check `out/_headers` keeps `/pob-calc/*` immutable and CSP retains `'wasm-unsafe-eval'` and `worker-src 'self'`.
   - Confirm no file exceeds 25 MiB and total assets stay under 20,000 (Workers static assets limits).
4. **Ship & verify live:**
   - Merge the same PR once the pin is in it, so the calculator never goes off; Workers Builds downloads the tarball fresh during build (`node_modules/.cache/pob-calc` is not cached).
   - `curl -sI $URL/pob-calc/<id>/manifest.json` → `200`, `cache-control: public, max-age=31536000, immutable`.
   - On desktop, paste a PoB code on `/character/`: Damage tab shows "PoB calc" figures.

Prebuild requires the generated data, lock and manifest to name the same full PoB2 commit when a browser artifact is enabled. This also applies to a local tarball. Set `sha256: null` and omit `POB_CALC_LOCAL` to build without a browser calculator. The runtime mismatch and unsupported-tree checks still protect Character.

## 2. Build-Site Link Import Proxy & KV Caching (`/api/pob-link`)

- **Cache:** KV `poe2-cache` (`CACHE`), key `pob-link:v1:<site>:<id>`. TTLs: **30 days** for 200 hits (codes are immutable), **10 min** for 404 misses, never cache 429/5xx.
- **Abuse limits:** D1 `daily_counts` table (`0002_daily_counts.sql`) tracks `pob-link:fetch` against `POB_LINK_DAILY_CAP` (cache hits do not count). Without `0002`, `/api/pob-link` and `/api/err` fail closed with `503`.
- **Invocation logs and traces are off and query strings redacted** (`observability` in `wrangler.jsonc`), so no IP or location is stored; the Worker's own lines below are what is kept.
- **Logging (PR #11):** `apps/web/worker/pobLink.ts` emits one structured `console.log({ pobLink: <outcome>, site, cache? })` per request (outcomes `hit`, `hit-missing`, `capped`, `code`, `missing`, `busy`, `failed`; no id or IP; `cache` is false when KV is not bound) and `console.warn` on KV get/put errors.
- **Disable link import:** unset `NEXT_PUBLIC_NINJA_PROXY_BASE` in Workers Builds and retry the build.
- **KV scope:** use D1 for counters, rate limits, TTLs, and cron purges; use KV only for edge-cached, eventually consistent reads.

## 3. Operational Gotchas

- **Never `wrangler versions upload` a test build:** with `preview_urls: true`, its version URL runs against production bindings. Branch testing goes through `wrangler preview` only.
- **Previews inherit nothing:** any new binding or var the Worker reads must be duplicated under `previews` in `apps/web/wrangler.jsonc`. Previews use rate-limit namespaces `3001–3003` (prod: `2001–2003`) and caps `500/500/200` (production: `5000/10000/5000`), sharing the account's 100k/day free D1 write budget.
- **Preview D1 migrations are manual:** `wrangler d1 migrations apply` resolves names only from top-level `d1_databases`, never `previews`. Apply new SQL files to `poe2-shares-preview` via the D1 query API and insert matching `d1_migrations` rows.
- **Daily caps** are 5,000 shares, 10,000 error reports and 5,000 link reads, sized so all three maxed fit the free plan (#184).
- **Docs-only pushes don't build:** Workers Builds skips pushes that change only `*.md` or `docs/*`, so a docs-only merge has no build check and the site stays on the last code deploy.
- **A preview build that fails within seconds of a merge** was cancelled because its branch was deleted.
- **Propagation lag:** deploys take ~10 s to reach all colos; requests right after deploy can briefly hit the previous Worker version.
- **Optional unverified check (requires owner OK — prod traffic):** `GET /api/pob-link?site=pobbin&id=_f7tT-Q58NvD` twice (verify KV hit without bumping `pob-link:fetch`) and a random nonexistent id twice within 10 min (verify negative cache).
