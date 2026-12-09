# Cloudflare roadmap

State as of 2026-12-08: the site runs as the Worker `poe2-companion` with static assets, on Workers Builds from `main`. D1 `poe2-shares` stores short share links. The Vercel import proxy has been removed (it only allowed the retired `*.pages.dev` origin). Build-site-link import runs through the Worker's own `/api/pob-link` (KV `poe2-cache` as `CACHE`; `NEXT_PUBLIC_NINJA_PROXY_BASE` set in Workers Builds); poe.ninja URL import stays off. The deploy command applies D1 migrations before `wrangler deploy`.

## 1. Pin the browser PoB engine

**What it is.** PoB2's own calc engine (unmodified PoB2 Lua on patched PUC Lua 5.2, compiled to WebAssembly) from [`Demonad112/disco-pob-calc`](https://github.com/Demonad112/disco-pob-calc). It runs in the visitor's browser in a module worker. The companion's build downloads a pinned release and serves it from `/pob-calc/<release id>/` on the companion's own domain, because browsers only start module workers from the page's own origin.

**What it does.** Without it, the Damage and defence numbers for a pasted PoB code are whatever the code carries plus the app's own estimates. With it, every skill group is calculated by PoB itself on the device, and the Damage tab shows those results as "PoB calc" (provenance `pob-calc`), so the rest of the analysis treats them as authoritative. No server and no per-request cost: it runs entirely on the visitor's device.

**Cost.** About 3.8 MB on first use (`engine.wasm` 180 KB gzipped plus the 3.4 MB core pack), then cached in the worker's Cache Storage. About 3 s to start, about 20 s per skill group, 370-530 MB of wasm memory. `browserEngineSuitable` keeps it off devices unlikely to have that memory, so phones mostly skip it. The largest file is well under the 25 MiB per-file limit for Workers static assets.

**Already in place.**
- CSP `'wasm-unsafe-eval'` and `worker-src 'self'`.
- `/pob-calc/*` cached `immutable` (the folder name is the tarball hash).
- `fetch-pob-calc.mjs` checks the download's sha256 and that `manifest.json`'s `pinCommit` matches the lock.
- An e2e spec (`e2e/pob-engine-browser.spec.ts`) that runs once a release is pinned.

**Current state (2026-12-08): shipped.** `apps/web/pob-calc.lock.json` pins tag `v0.23.1-1`, `pinCommit` `7d6f530` (PoB2 0.23.1) and its `sha256` (commit `2b7358c`), so every build serves the engine. The setup steps and prompt below are kept as the runbook for the next PoB2 bump (for 1.0: publish a new engine release, `--update` the lock, refresh the oracle fixtures).

The engine refuses a code whose declared passive tree is newer than the shipped one (`unsupportedTree` in `apps/web/src/lib/usePobEngine.ts`), so a 1.0 code is never calculated against the 0.5 tree.

**Setup.**
1. **Publish the release (engine repo).** Check that the latest Actions run on `disco-pob-calc` `main` is green. Then Releases → Draft a new release → tag `v0.23.1-1` on `main` → Publish. The tag push runs `.github/workflows/pages.yml`: the emsdk build, parity tests, e2e, `scripts/release-tarball.sh`, and finally `release`, which attaches `pob-calc-7d6f530cbdab20389ff8bc6ba97a37ac27f74e41.tar.gz` and its `.sha256` to that release. Wait for that job to finish. It's the full CI, so expect a long run.
2. **Pin it (this repo).** `node apps/web/scripts/fetch-pob-calc.mjs --update v0.23.1-1` reads the published `.sha256` and writes it into the lock.
3. **Check it locally.** `npm run build -w @poe2/web` should print `fetch-pob-calc: PoB 0.23.1 @ 7d6f530 -> public/pob-calc/<16 hex>/`. Then `npx playwright test e2e/pob-engine-browser.spec.ts --project desktop --trace off` should pass rather than skip.
4. **Ship it.** Commit the lock in a PR and merge. Workers Builds downloads the tarball from GitHub Releases during the build, which needs no token because the repo is public.
5. **Verify live.**
   - `curl -sI $URL/pob-calc/<id>/manifest.json` returns 200 with `cache-control: public, max-age=31536000, immutable`.
   - On a desktop, paste a PoB code on `/character/`: the Damage tab gains "PoB calc" figures after about 20 s per skill group.

**Risks.**
- The build fails on purpose if the tarball's hash or `manifest.json` commit doesn't match the lock. That blocks a swapped binary.
- A GitHub Releases outage during a build also fails it, because the download retries 4 times and then stops. Workers Builds' dependency cache doesn't cover `node_modules/.cache/pob-calc`, so every build downloads it fresh.
- Moving to a new PoB2 version later means bumping both repos together (engine README, "Bump PoB2"), including the oracle fixtures in `packages/core/test/reference`.

### Prompt: pin the browser PoB engine

Run after step 1 (the release exists), in a Claude Code session on this repo:

```text
Goal: ship the browser PoB engine on poe2-companion by pinning the disco-pob-calc release v0.23.1-1.
Repo: Demonad112/POE-2-Companion. Read apps/web/scripts/fetch-pob-calc.mjs, apps/web/pob-calc.lock.json,
apps/web/src/lib/pobEngineBrowser.ts, apps/web/src/lib/usePobEngine.ts and apps/web/e2e/pob-engine-browser.spec.ts first.
Engine source (read-only, public): https://github.com/Demonad112/disco-pob-calc (see its README "Releases" and
"Bump PoB2").

1. Confirm the release exists and matches: the tag v0.23.1-1 has assets
   pob-calc-7d6f530cbdab20389ff8bc6ba97a37ac27f74e41.tar.gz and .sha256, and the lock's pinCommit is that commit.
   If the release is missing, stop and tell me; do not build or upload one yourself.
2. Run `node apps/web/scripts/fetch-pob-calc.mjs --update v0.23.1-1`; show the lock diff (only sha256 should change).
3. Build: `npm run build -w @poe2/web` with NEXT_PUBLIC_SHARE_API_BASE=/ and
   NEXT_PUBLIC_SITE_URL=https://poe2-companion.demonad.workers.dev. Confirm the "PoB 0.23.1 @ 7d6f530 ->
   public/pob-calc/<id>/" line, list out/pob-calc/<id>/ with sizes, and check no file exceeds 25 MiB and the total
   asset count stays under 20,000 (Workers static assets limits).
4. Check out/_headers: /pob-calc/* is immutable, CSP still has 'wasm-unsafe-eval' and worker-src 'self', and no new
   origins were needed in connect-src (the engine is same-origin).
5. Tests: `npm run check`, then `npx playwright test e2e/pob-engine-browser.spec.ts --project desktop --trace off`;
   it must PASS (not skip). If it fails, find the root cause; do not skip or loosen the test.
6. `npx wrangler deploy --dry-run --config apps/web/wrangler.jsonc` must succeed and list the extra assets.
7. Commit only apps/web/pob-calc.lock.json (plus a one-line README note that the engine ships), open a draft PR, and
   give me the post-merge checks: the Workers Builds log line, curl -sI $URL/pob-calc/<id>/manifest.json (200,
   immutable), and a manual desktop test (paste a code, Damage tab shows "PoB calc").
```

## 2. Bring import back with a proxy on this Worker (replaces Vercel)

**What it does.** The browser can't read poe.ninja, pobb.in, Maxroll, poe2db, Pastebin or Rentry directly because they send no CORS headers. A route on this Worker does that read server-side, on the same origin. That means no third-party host, no CORS allowlist to maintain, and the CSP stays `'self'`. To turn it on, set `NEXT_PUBLIC_NINJA_PROXY_BASE=https://poe2-companion.demonad.workers.dev` and rebuild.

**What comes back:**

| Endpoint | Feature | Expected to work? |
|---|---|---|
| `/api/pob-link?site=&id=` | Paste a pobb.in / Maxroll / poe2db / Pastebin / Rentry link instead of the code | Yes. These hosts serve the code to a plain server-side GET. |
| `/api/character` | Import from a poe.ninja profile URL | Unlikely while poe.ninja's Cloudflare challenge (NP1-1, 2026-11-18) stands. Worker requests get challenged like any other bot. |
| `/api/ladder` | "Top builds of your class run X" comparison | Same block. It also needs the schema-less protobuf decode from the old Vercel proxy's source, which isn't in this repo. |

Start with `/api/pob-link` only. Leave `NINJA_IMPORT_BLOCKED = true` until poe.ninja allows sanctioned access.

**Current state (2026-12-08): `/api/pob-link` is live** (`apps/web/worker/pobLink.ts`, tests in `apps/web/test/pobLinkProxy.test.ts`). KV namespace `poe2-cache` is pinned as `CACHE` in `wrangler.jsonc`, and Workers Builds sets `NEXT_PUBLIC_NINJA_PROXY_BASE=https://poe2-companion.demonad.workers.dev`, so link import is on in the UI. The fetch cap uses the shared `daily_counts` table from migration `0002`, which also holds the error beacon's counts. `/api/character` and `/api/ladder` are not routed, and `NINJA_IMPORT_BLOCKED` stays `true`. To turn link import off, unset the build variable and retry the build (README, "Build and deploy").

## 3. Preview builds

**What it does.** Every non-`main` branch gets its own preview URL, built and deployed by Workers Builds, so a PR can be clicked through before merge. With its own D1, test shares never reach production.

**How.**
1. `npx wrangler d1 create poe2-shares-preview`, then apply `apps/web/migrations/0001_shares.sql` and `0002_daily_counts.sql` to it (without `0002`, `/api/pob-link` and `/api/err` fail closed with 503).
2. Pin its id in `previews.d1_databases` in `apps/web/wrangler.jsonc`.
3. Set `"preview_urls": true`.
4. In Workers Builds, turn on non-production builds with the deploy command `npx wrangler preview --config apps/web/wrangler.jsonc`.

**Risk.** Do steps 1-2 before step 3. A preview URL without its own database uses the production `DB` binding.

**Current state (2026-12-09): shipped.** Steps 1-4 are done: `poe2-shares-preview` (`0bd40ae9-…`) has `0001` and `0002`, and `wrangler.jsonc` has `"preview_urls": true` and a full `previews` block. Previews inherit no bindings or vars from the top level, so the block repeats what the Worker reads: `DB` (preview D1), rate limiters on namespaces 3001-3003 (production: 2001-2003), caps 500 shares / 500 beacons / 200 link fetches a day (worst case ~2.7k D1 rows of the account's 100k-a-day free budget, which production shares) and observability. `CACHE` is left out on purpose, so a branch can't write production KV; preview link reads go upstream. Crons don't run for Previews. Workers Builds non-production builds are on (deploy command `npx wrangler preview --config apps/web/wrangler.jsonc`; build variables and the smoke test are in `docs/plans/cloudflare-followups-handoff.md`). Link import is off in Previews because `NEXT_PUBLIC_NINJA_PROXY_BASE` is not set for them.

## 4. KV: what it's for here

D1 stays the store of record: shares need TTLs, the daily cap and a cron purge, and that's SQL work. KV is a global, eventually consistent key-value cache. Reads are served from Cloudflare's edge, and the free plan includes 100k reads/day. Here it would:

- **Cache upstream reads for the proxy.** A pobb.in / Maxroll id never changes its code, so a KV hit skips the upstream fetch entirely. That's faster for users, lowers the risk of being rate-limited or blocked upstream, and keeps working when the upstream site is down.
- **Cache poe.ninja data** (economy and ladder snapshots, if access returns) with a TTL. Every visitor then shares one fetch per interval instead of each one triggering an upstream call.
- **Store negative results** ("that link has no build") for a short time, so repeated bad links don't hammer upstream sites.
- **Hold short-link reads (optional, later).** A read-through cache in front of D1 for hot `/character/<id>` links. D1 is already fast at this traffic, so do this only if D1 reads show up in metrics.

KV is **not** for counters, rate limits or anything that needs read-after-write. Writes can take up to about 60 s to show up in other regions, and each key can be written about once a second. That kind of state belongs in D1 or Durable Objects.

## Prompt: set up KV and the Worker proxy

Copy into a new Claude Code session on this repo:

```text
Goal: restore build-site-link import (pobb.in, Maxroll, poe2db, Pastebin, Rentry) by adding a same-origin proxy route to
the existing Worker, cached in Workers KV. Repo: Demonad112/POE-2-Companion, Worker config apps/web/wrangler.jsonc,
Worker code apps/web/worker/. Read apps/web/src/lib/proxy.ts, apps/web/src/components/ImportBar.tsx (fetchSiteCode) and
packages/core (parseBuildSiteLink, pobSiteLink, looksLikePobCode) first; the client contract is fixed:
GET /api/pob-link?site=<site>&id=<id> → 200 {"code": "<pob code>"} | 404 {"error": "<user-facing message>"} |
429/503 with Retry-After when upstream is busy.

1. KV: create the namespace with `npx wrangler kv namespace create poe2-cache` (Workers Builds' default token can't
   create it, same as D1), and pin its id in wrangler.jsonc as binding CACHE. Add a matching previews.kv_namespaces entry
   with no id (preview builds are off).
2. Route: in worker/index.ts dispatch /api/pob-link to a new worker/pobLink.ts. Validate site against the allowlist
   from packages/core and id against a strict per-site regex BEFORE building any upstream URL (no SSRF: the upstream URL
   is built only from a fixed per-site template, never from user input beyond the validated id). GET-only, 405 otherwise.
3. Upstream fetch: fixed per-site URL templates, 8 s timeout via AbortSignal.timeout, a descriptive User-Agent with no
   personal data, cap the body at 2 MB, extract the code and check it with looksLikePobCode.
4. Cache: key `pob-link:v1:<site>:<id>`. Hits return immediately. Successes go in with expirationTtl 30 days (codes
   behind an id are immutable); "no build" 404s for 10 minutes; never cache 429/5xx. Wrap cache.put in ctx.waitUntil.
   Add Cache-Control on responses (public, max-age=86400 for 200; no-store for errors).
5. Abuse: reuse the share API's daily-cap approach (D1 counter, var POB_LINK_DAILY_CAP=5000) for upstream fetches
   only (cache hits don't count). Return 429 with Retry-After when exceeded.
6. Same security headers as the share API (read how worker/shares.ts applies out/_headers); JSON content type.
7. Tests (vitest, like the existing worker tests): allowlist and id validation, cache hit skips fetch, TTLs per
   outcome, 429 not cached, cap enforced, oversize body rejected, 405.
8. Set NEXT_PUBLIC_NINJA_PROXY_BASE=https://poe2-companion.demonad.workers.dev only as a documented Workers Builds
   variable in README (do not hard-code it); NINJA_IMPORT_BLOCKED stays true (poe.ninja endpoints are out of scope).
9. Run npm run check, the build, and `npx wrangler deploy --dry-run --config apps/web/wrangler.jsonc` (must list
   env.CACHE). Open a draft PR. List the manual steps I must do (KV create, paste id, build variable, retry build).
```
