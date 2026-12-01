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

The output goes to `apps/web/out`. The site deploys on Cloudflare Pages through its git integration:

- Build command: `npm ci && npm run build`
- Output directory: `apps/web/out`
- Environment: `NODE_VERSION=22`, `NEXT_PUBLIC_SITE_URL=https://poe-2-companion.pages.dev`

Optional build-time variables:

- `NEXT_PUBLIC_NINJA_PROXY_BASE`: poe.ninja proxy base URL.
- `NEXT_PUBLIC_POB_ENGINE_BASE`: server PoB engine fallback.

The browser PoB engine is fetched at build time from the release pinned in `apps/web/pob-calc.lock.json`. While its `sha256` is `null`, the site builds without it.

## License

MIT. See [LICENSE](LICENSE).
