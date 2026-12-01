# Cloudflare roadmap

State as of 2026-12-01: the site runs as the Worker `poe2-companion` with static assets, on Workers Builds from `main`. D1 `poe2-shares` stores short share links. The Vercel import proxy has been removed (it only allowed the retired `*.pages.dev` origin). URL import and build-site-link import are off until `NEXT_PUBLIC_NINJA_PROXY_BASE` points at a proxy again.

## 1. Pin the browser PoB engine

**What it is.** PoB2's own calc engine (Lua compiled to WebAssembly, from `Demonad112/disco-pob-calc`) running in the visitor's browser, in a module worker. The build downloads it and serves it from `/pob-calc/<release id>/`.

**What it does.** Today the analysis only shows numbers that poe.ninja or the PoB code already contain, plus the app's own estimates. With the engine pinned, the site works out DPS, EHP and defences the same way Path of Building does, from a pasted code, with no server. Those figures carry provenance `pob-calc`, so the rest of the app treats them as authoritative rather than estimated.

**Cost.** About 3.8 MB on first use (cached after that), about 3 s to start, about 20 s per skill group, and 370-530 MB of wasm memory. `browserEngineSuitable` keeps it off devices unlikely to have that memory.

**How.**
1. Publish a release in `disco-pob-calc` built from `pinCommit` (`7d6f530c…`) with its `.sha256` file.
2. Run `node apps/web/scripts/fetch-pob-calc.mjs --update <tag>`. This writes the sha256 into `apps/web/pob-calc.lock.json`.
3. Commit the lock file. The next build log should no longer say "no release pinned yet".

**Risk.** The build fails if the tarball's sha256 or `manifest.json` commit doesn't match the lock. That's intended: it stops a swapped binary from shipping.

## 2. Bring import back with a proxy on this Worker (replaces Vercel)

**What it does.** The browser can't read poe.ninja, pobb.in, Maxroll, poe2db, Pastebin or Rentry directly because they send no CORS headers. A route on this Worker does that read server-side, on the same origin. That means no third-party host, no CORS allowlist to maintain, and the CSP stays `'self'`. To turn it on, set `NEXT_PUBLIC_NINJA_PROXY_BASE=https://poe2-companion.demonad.workers.dev` and rebuild.

**What comes back:**

| Endpoint | Feature | Expected to work? |
|---|---|---|
| `/api/pob-link?site=&id=` | Paste a pobb.in / Maxroll / poe2db / Pastebin / Rentry link instead of the code | Yes. These hosts serve the code to a plain server-side GET. |
| `/api/character` | Import from a poe.ninja profile URL | Unlikely while poe.ninja's Cloudflare challenge (NP1-1, 2026-11-18) stands. Worker requests get challenged like any other bot. |
| `/api/ladder` | "Top builds of your class run X" comparison | Same block. It also needs the schema-less protobuf decode from the old Vercel proxy's source, which isn't in this repo. |

Start with `/api/pob-link` only. Leave `NINJA_IMPORT_BLOCKED = true` until poe.ninja allows sanctioned access.

## 3. Preview builds

**What it does.** Every non-`main` branch gets its own preview URL, built and deployed by Workers Builds, so a PR can be clicked through before merge. With its own D1, test shares never reach production.

**How.**
1. `npx wrangler d1 create poe2-shares-preview`, then apply `apps/web/migrations/0001_shares.sql` to it.
2. Pin its id in `previews.d1_databases` in `apps/web/wrangler.jsonc`.
3. Set `"preview_urls": true`.
4. In Workers Builds, turn on non-production builds with the deploy command `npx wrangler preview --config apps/web/wrangler.jsonc`.

**Risk.** Do steps 1-2 before step 3. A preview URL without its own database uses the production `DB` binding.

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
