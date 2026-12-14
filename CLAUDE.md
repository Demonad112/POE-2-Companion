# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Node 22+. npm workspaces: `@poe2/core` (packages/core), `@poe2/data` (packages/data, JSON only), `@poe2/web` (apps/web).

```bash
npm ci
npm run dev                              # builds core, syncs data, then next dev
npm run check                            # typecheck + lint + all unit tests (what CI's `check` job runs, minus coverage)
npm run test:coverage -w @poe2/core      # coverage floors: 90% statements / 75% branches; CI enforces, never lower them
npm run build -w @poe2/web               # static export to apps/web/out (+ CSP hashes)
npm run e2e -w @poe2/web -- --trace off  # Playwright smoke tests against apps/web/out; build first
```

Single tests:

```bash
npx vitest run test/tree-version-check.test.ts          # from packages/core or apps/web
npx vitest run -t "name substring"
npx playwright test e2e/layout.spec.ts --project desktop --trace off   # from apps/web
```

Gotchas:
- `apps/web` resolves `@poe2/core` to its built `dist/`. Typechecking or testing web on a fresh checkout or after core changes needs `npm run build -w @poe2/core` first (root `typecheck` and web `prebuild` do this).
- Web `typecheck` covers two projects: the Next app and `apps/web/worker` (`tsc -p worker`).
- E2E import specs need the build made with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` (as CI does); without it, poe.ninja import is disabled and those specs time out.
- If Playwright can't find its browser build, point it at an installed Chromium with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome` (read by `playwright.config.ts`).
- The e2e suite is long (~300 tests across `mobile` and `desktop` projects); run it in the background.

## Architecture

- **`packages/core`**: the analysis engine, pure TypeScript with no I/O. `src/analyze.ts` is the single entry point: it takes a character model (from a PoB code via `src/pob/`, or poe.ninja via `src/ninja/`) plus game data, and returns the whole report (defence, DPS, gear, gems, recommendations, reconciliation, warnings). **The web app must contain no analysis logic of its own**: put it in core and render the result.
- **`packages/data/generated`**: pre-generated game data (passive tree, mods, bases, skills, atlas tree, …) with `version.json` naming the game patch and PoB2 commit it came from. It is produced by an extractor that lives outside this repo; `apps/web/scripts/sync-data.mjs` only copies it into the site.
- **`apps/web`**: Next.js **static export**; all user state is in `localStorage`. Data JSON is fetched at runtime via hooks in `src/lib/use*.ts`. Hand-written guide content (bosses, atlas, roadmap, strategies, meta builds) lives in `src/data/*.ts`, each row carrying a `SourceRef` with `asOfPatch`.
- **Browser PoB engine**: `scripts/fetch-pob-calc.mjs` downloads the release pinned in `apps/web/pob-calc.lock.json` at build time; `src/lib/usePobEngine.ts` runs it and core's `pob/engine.ts` applies the result. It refuses codes whose declared passive tree differs from the shipped data (`unsupportedTree`).
- **Cloudflare Worker** (`apps/web/worker`, config `apps/web/wrangler.jsonc`): serves the static assets and only handles `/api/shares`, `/character/<id>` short links, the `/api/err` error beacon, the `/api/pob-link` build-site proxy, 404s, and a daily cron that purges expired shares and old counts. Uses D1 (`poe2-shares`, binding `DB`) and optional KV (`CACHE`); migrations are in `apps/web/migrations` and are applied by hand (`npx wrangler d1 migrations apply poe2-shares --remote`), not by deploys. Deployed by Workers Builds from `main`; check Worker changes with `npx wrangler deploy --dry-run --config apps/web/wrangler.jsonc`.
- **Cloudflare resources** (for the Cloudflare MCP connector; ids are not secrets): Worker `poe2-companion` (Workers Builds trigger `644dbf85-0ad6-4214-b4a1-fdf10ec0d620`, build vars and deploy command live there, not in the repo), D1 `poe2-shares` `c32f66a9-4cb0-4bbe-bc51-9b9544912a33`, KV `poe2-cache` `25370931f834485598dc04b4384e9c4e`. The deploy command runs `d1 migrations apply` before `wrangler deploy`. Latest builds: `GET /accounts/{id}/builds/workers/515e3760beb8433b8eb69c7b35964333/builds` (Worker script tag; the trigger and script-name paths return 404 or an empty list). Build detail and logs: `/accounts/{id}/builds/builds/{uuid}` and `/logs`; keep each MCP call under 60 s (one status check per call, no long poll loops). Worker logs: `/workers/observability/telemetry/query`.
- **`tools/userscript`**: browser userscript, copied into the site by `scripts/copy-tools.mjs`.

### Patch and data versioning

- `NEXT_PUBLIC_*` variables are inlined at build time, so changing one needs a rebuild. `NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES` and `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` (in `apps/web/src/lib/constants.ts`; see README) are the patch-day switches.
- The tree check in `core/src/tree/index.ts` (`checkTreeVersion`) marks a character stale if node ids are missing **or** the character's declared tree version differs from the data's `treeName`. When it is stale, keystones aren't trusted from the tree. Keep that gate whenever the tree data is touched.
- Bumping PoB2 or the data means regenerating `packages/data/generated`, `pob-calc.lock.json` and the reference fixtures together. The runbook is `docs/cloudflare-roadmap.md` §1.

### Tests

- Core golden tests (`packages/core/test/golden.test.ts`) pin a stable projection of `analyze()` output for a reference character and patched variants. See `packages/core/test/golden/README.md`. To update after an intended change: `npx vitest run -u` in `packages/core`, review the diff, and commit the `*.expected.json` files with the change.
- Real PoB codes used as oracle inputs live under `packages/core/test/reference/<name>/`.
- Test names and comments use internal tracking codes (e.g. HG1, NI1, DATA-1, PB-5); search for the code to find related tests.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `Demonad112/POE-2-Companion`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `CONTEXT.md` and `docs/adr/`, shared across all workspaces. See `docs/agents/domain.md`.


Add as a new ## E2E Test Conventions section near any existing Testing section in CLAUDE.md.\n\n## E2E Test Conventions
- Do not anchor e2e waits on visual heading elements like the character-name heading. Use stable `data-testid` selectors instead.
- After any UI change above the fold (headers, plates, banners), run the phone-viewport above-the-fold test before pushing.
Add under a ## PR Workflow or ## Git section in CLAUDE.md.\n\n## PR Workflow
- When asked to 'merge when green', subscribe to PR activity, keep monitoring CI, and merge each PR as soon as its checks pass. Do not end the session with green-pending PRs unmerged without telling the user what is left.
- Before pushing UI changes, run the e2e suite locally so CI failures do not delay the merge.
Add under a ## Workflow or ## Handoff Docs section in CLAUDE.md.\n\n## Handoff Docs
- Implementation handoffs are organized by phase (Phase A/B/C...). Build each phase on its own branch and open a separate PR, stacking it on the previous phase's branch if that PR is not yet merged.
