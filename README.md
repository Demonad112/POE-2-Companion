# POE-2-Companion

An unofficial Path of Exile 2 endgame companion. Paste a Path of Building 2 code and get a ranked, evidence-backed read of the character (gear, skills, defences, damage), along with a progression checklist, an Atlas planner and a farming dashboard. Not affiliated with or endorsed by Grinding Gear Games.

Static Next.js site; all state lives in the browser (`localStorage`).

## Layout

| Path | What it is |
|---|---|
| `apps/web` | The website (Next.js static export to `apps/web/out`). |
| `packages/core` | The analysis engine (pure TypeScript, no I/O). The web app imports its built `dist/`. |
| `packages/data/generated` | Pre-generated PoE2 game data (JSON), copied into the site at build time. |
| `tools/userscript` | Browser userscript, served by the site at `/poe2-companion.user.js`. |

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

End-to-end smoke tests against the built site:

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
- Deploy command: `npx wrangler deploy --config apps/web/wrangler.jsonc`
- Build variables: `NODE_VERSION=22`, `NEXT_PUBLIC_SHARE_API_BASE=/`, `NEXT_PUBLIC_SITE_URL=https://poe2-companion.demonad.workers.dev`
- Non-production builds: off until the `poe2-shares-preview` database exists and its id is pinned

Static files are served straight from assets. The Worker (`apps/web/worker`) only runs for `/api/shares`, `/character/<id>` short links, 404s and a daily cron that purges expired shares. Short links are stored in the D1 database `poe2-shares` (binding `DB`); its tables are in `apps/web/migrations`.

`NEXT_PUBLIC_*` variables are baked in at build time, so changing one needs a rebuild.

Optional build-time variables:

- `NEXT_PUBLIC_NINJA_PROXY_BASE`: poe.ninja / build-site proxy base URL. Unset by default, which turns off URL and build-site-link import (Paste still works). Its origin is added to the CSP at build.
- `NEXT_PUBLIC_POB_ENGINE_BASE`: server PoB engine fallback.
- `NEXT_PUBLIC_LEAGUES`: the live challenge leagues, comma-separated, newest first (the first is the trade league). Unset keeps the list in `apps/web/src/lib/constants.ts`.
- `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED=1`: patch-day banner ("New patch: some data may be outdated") while the game data still predates the live patch.

- `NEXT_PUBLIC_LIVE_PATCH`: the patch players are on (e.g. `1.0.0`). Defaults to the data's patch. When it starts a newer league line than a guide row's `asOfPatch`, that row is labelled "Written for 0.5".

On patch day, set these in Workers Builds and retry the build; no code change is needed until the data itself is regenerated.

The browser PoB engine is fetched at build time from the release pinned in `apps/web/pob-calc.lock.json`. While its `sha256` is `null`, the site builds without it.

## License

MIT. See [LICENSE](LICENSE).
