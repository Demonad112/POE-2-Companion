# POE-2-Companion

An unofficial Path of Exile 2 endgame companion. Paste a Path of Building 2 code and get a ranked, evidence-backed read of the character (gear, skills, defences, damage), along with a campaign and endgame checklist, an Atlas planner, build guides and trade search. The farming page is a ranked list; its planner is hidden until its 1.0 values are verified. Not affiliated with or endorsed by Grinding Gear Games.

Static Next.js site; all state lives in the browser (`localStorage`). How each page behaves is in [docs/site.md](docs/site.md), settled choices are in [docs/decisions.md](docs/decisions.md), and open work is in GitHub issues.

## Layout

| Path | What it is |
|---|---|
| `apps/web` | The website (Next.js static export to `apps/web/out`). |
| `packages/core` | The analysis engine (pure TypeScript, no I/O). The web app imports its built `dist/`. |
| `packages/data/generated` | Pre-generated PoE2 game data (JSON), copied into the site at build time. |
| `packages/pob-calc` | Path of Building 2's own calculator, compiled to run in the browser. |
| `tools/pob2`, `scripts/pob2` | The extractor that turns PoB2 into the game data. |
| `tools/userscript` | Browser userscript, served by the site at `/tools/poe2-companion.user.js`. |

## Develop

Requires Node 22 or later.

```bash
npm ci
```

```bash
npm run dev
```

`dev` and `build` build `@poe2/core` first. If you run `tsc` inside an app on a fresh checkout, build core first (`npm run build -w @poe2/core`).

## Check

```bash
npm run check
```

That runs typecheck, lint and unit tests. Core coverage (90% statements / 75% branches floor):

```bash
npm run test:coverage -w @poe2/core
```

End-to-end smoke tests against the built site (set `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` for the build, or the import tests time out):

```bash
npm run build && npm run e2e -w @poe2/web
```

## Build and deploy

```bash
npm run build
```

The output goes to `apps/web/out`. The site runs as a Cloudflare Worker with static assets (`apps/web/wrangler.jsonc`), deployed by Workers Builds from `main`:

- Root directory: repository root
- Build command: `npm run build -w @poe2/web` (Workers Builds runs `npm clean-install` first)
- Deploy command: `npx wrangler d1 migrations apply poe2-shares --remote --config apps/web/wrangler.jsonc && npx wrangler deploy --config apps/web/wrangler.jsonc`
- Build variables: `NODE_VERSION=22`, `NEXT_PUBLIC_SHARE_API_BASE=/`, `NEXT_PUBLIC_SITE_URL=https://poe2-companion.demonad.workers.dev`
- Non-production builds: deploy command `npx wrangler preview --config apps/web/wrangler.jsonc` (every non-`main` branch gets a public Preview URL). Previews use only the `previews` block of `wrangler.jsonc`: D1 `poe2-shares-preview`, their own rate-limit namespaces (3001-3003; production uses 2001-2003), low daily caps (worst case ~2.7k D1 rows a day, out of the account-wide free-plan budget of 100k that production also draws on), no KV (link reads go upstream) and no cron. Its build variables are set separately in Workers Builds (`NODE_VERSION`, `NEXT_PUBLIC_SHARE_API_BASE`, `NEXT_PUBLIC_SITE_URL`); `NEXT_PUBLIC_NINJA_PROXY_BASE` is left unset, so link import is off in Previews. Deleting a branch deletes its Preview.

Static files are served straight from assets. The Worker (`apps/web/worker`) only runs for:

- `/api/shares` and `/character/<id>` short links, stored in the D1 database `poe2-shares` (binding `DB`).
- `POST /api/err`: an anonymous error beacon. It keeps per-day counts of a fixed `kind` (render, uncaught, rejection, analyze, engine) and route, nothing else. Read them with `npx wrangler d1 execute poe2-shares --remote --command "SELECT * FROM daily_counts WHERE name LIKE 'err:%' ORDER BY day DESC, n DESC"`.
- `GET /api/pob-link?site=&id=`: reads the PoB code behind a pobb.in, Maxroll, poe2db, Pastebin or Rentry link, cached in the optional KV binding `CACHE`. Off in the UI until `NEXT_PUBLIC_NINJA_PROXY_BASE` is set (below). Each request logs one `{ pobLink: <outcome>, site, cache? }` line (outcomes `hit`, `hit-missing`, `capped`, `code`, `missing`, `busy`, `failed`; never the id), so Workers observability shows the KV hit rate.
- 404s, and a daily cron that purges expired shares and counts older than 30 days.

Tables are in `apps/web/migrations`. The Workers Builds deploy command applies pending migrations before deploying (`npx wrangler d1 migrations apply poe2-shares --remote --config apps/web/wrangler.jsonc && npx wrangler deploy --config apps/web/wrangler.jsonc`), so a merged migration goes live with its code. Keep migrations additive (`IF NOT EXISTS`): the old Worker version serves against the new schema until the deploy finishes. To check for drift, `npx wrangler d1 migrations list poe2-shares --remote --config apps/web/wrangler.jsonc` lists migrations not yet applied to the remote database (none means it matches `apps/web/migrations`). Previews don't apply migrations, and `d1 migrations apply` can't resolve `poe2-shares-preview` (it's only listed under `previews`, wrangler 4.169.1), so apply every new migration to it by hand in the same PR: run the file through the D1 query API (`POST /accounts/{id}/d1/database/0bd40ae9-c772-4d4b-ab52-3bbcb4710696/query`), then `INSERT INTO d1_migrations (name) VALUES ('<file name>')`.

Per-client burst limits (`ratelimits` in `wrangler.jsonc`: 5 share creates, 10 beacons, 20 link reads per IPv4 address or IPv6 /64 per minute) answer 429 with `Retry-After`; the link import backs off on its own and Copy link falls back to the long link.

Daily caps are Worker vars in `wrangler.jsonc` (`SHARE_DAILY_CAP`, `ERR_DAILY_CAP`, `POB_LINK_DAILY_CAP`), sized to stay under the free-plan D1 write budget with all three maxed; refused requests write nothing.

Build-site link import is on: KV namespace `poe2-cache` is pinned as `CACHE` in `apps/web/wrangler.jsonc`, and Workers Builds sets `NEXT_PUBLIC_NINJA_PROXY_BASE=https://poe2-companion.demonad.workers.dev`. Unset that variable and retry the build to turn it off. poe.ninja import stays off (`NINJA_IMPORT_BLOCKED` in `apps/web/src/lib/proxy.ts`).

`NEXT_PUBLIC_*` variables are baked in at build time, so changing one needs a rebuild.

Optional build-time variables:

- `NEXT_PUBLIC_NINJA_PROXY_BASE`: poe.ninja / build-site proxy base URL. Unset by default, which turns off URL and build-site-link import (Paste still works). Its origin is added to the CSP at build.
- `NEXT_PUBLIC_POB_ENGINE_BASE`: server PoB engine fallback.
- `NEXT_PUBLIC_LEAGUES`: the live challenge leagues, comma-separated, newest first (the first is the trade league). Unset keeps the list in `apps/web/src/lib/constants.ts`.
- `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED=1`: patch-day banner ("New patch: some data may be outdated") while the game data still predates the live patch.
- `NEXT_PUBLIC_LAUNCH_AT`: the 1.0 start instant as ISO 8601 with a zone (`2026-12-11T19:00:00Z`). Its week is over, so it has no effect now. It shows a strip on every page with the time in the viewer's zone, flips to "1.0 is live" at that instant and hides after 7 days. Unset or without a zone: no strip.
- `NEXT_PUBLIC_LIVE_PATCH`: the patch players are on (e.g. `1.0.0`). Defaults to the data's patch. When it starts a newer league line than a guide row's `asOfPatch`, that row is labelled "Written for 0.5", and meta builds from the older line leave the home counts and search and move under a "kept for reference" notice on the Builds tab.

On patch day, set these in Workers Builds and retry the build; no code change is needed until the data itself is regenerated.

The browser PoB engine is fetched at build time from the release pinned in `apps/web/pob-calc.lock.json`. While its `sha256` is `null`, the site builds without it.

## License

MIT. See [LICENSE](LICENSE).
