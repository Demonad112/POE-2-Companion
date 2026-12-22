# AGENTS.md

Instructions for coding agents working in this repository.

## Commands

Node 22+. npm workspaces: `@poe2/core` (packages/core), `@poe2/data` (packages/data, JSON only), `@poe2/pob-calc` (packages/pob-calc, the browser PoB engine), `@poe2/web` (apps/web).

```bash
npm ci
npm run dev                              # builds core, syncs data, then next dev
npm run check                            # typecheck + lint + all unit tests (CI's `check` job also runs coverage, `npm audit --omit=dev --audit-level=high` and a parse of `.claude/settings.json`)
npm run test:coverage -w @poe2/core      # coverage floors: 90% statements / 75% branches; CI enforces, never lower them
npm run build -w @poe2/web               # static export to apps/web/out (+ CSP hashes)
npm run e2e -w @poe2/web -- --trace off  # Playwright smoke tests; CI runs these. Coding agents run them only when the owner asks (see PR Workflow)
npm run js-budget -w @poe2/web             # first-load JS (gzip) per page vs apps/web/js-budget.json; build first; `-- --update` resets it to today + 5%
npm run test:scripts                     # node --test for the extractor scripts (no Lua needed; part of `check`)
npm run build -w @poe2/pob-calc          # browser PoB engine: native + wasm (emsdk) + packs; tests and specs in packages/pob-calc/README.md (not part of `check`)
```

Single tests:

```bash
npx vitest run test/tree-version-check.test.ts          # from packages/core
npx vitest run -t "name substring"
npx playwright test e2e/layout.spec.ts --project desktop --trace off   # from apps/web
```

Gotchas:
- `apps/web` resolves `@poe2/core` to its built `dist/`. Typechecking or testing web on a fresh checkout or after core changes needs `npm run build -w @poe2/core` first (root `typecheck` and web `prebuild` do this).
- Web `typecheck` covers two projects: the Next app and `apps/web/worker` (`tsc -p worker`).
- E2E gotchas and test conventions are in `apps/web/AGENTS.md`; read it before running or writing e2e tests.

## Architecture

- **`packages/core`**: the analysis engine, pure TypeScript with no I/O. `src/analyze.ts` is the single entry point: it takes a character model (from a PoB code via `src/pob/`, or poe.ninja via `src/ninja/`) plus game data, and returns the whole report (defence, DPS, gear, gems, recommendations, reconciliation, warnings). **The web app must contain no analysis logic of its own**: put it in core and render the result.
- **`packages/data/generated`**: pre-generated game data (passive tree, mods, bases, skills, atlas tree, …) with `version.json` naming the game patch and PoB2 commit it came from. `apps/web/scripts/sync-data.mjs` only copies it into the site. Never edit it by hand.
- **PoB2 data extractor** (in this repo): `npm run pob2:sync -- --commit <sha>` fetches PoB2 into `vendor/pob2/` (gitignored; only `vendor/pob2/PIN.json` is committed; 8–15 min) and `npm run pob2:verify` checks it against the pin. Sync is a no-op when `vendor/pob2` already verifies for the requested commit (`--pinned` means the commit in PIN.json; `--force` refetches). Specs: `npm run pob2:spec` (busted; local LuaJIT, else the `testsImage` via Docker). `npm run data:build` runs the Lua exporters (`tools/pob2/export/*.lua`, via `scripts/pob2/run.mjs`) and the builders in `packages/data/scripts/` to rewrite `mod-tiers`, `bases`, `pob-skills`, `skill-levels`, `soul-cores`, `monster-stats`, `passive-tree` and `version.json`. It needs LuaJIT with lua-utf8 (`scripts/pob2/install-luajit.sh`, built from source; distro LuaJIT cannot parse PoB's `+=`) or Docker with PIN.json's `testsImage`. CI's `pob2-data` job checks that `data:build` reproduces `packages/data/generated` (see `.github/workflows/ci.yml`). Mod stat ids come from PoB2 alone (`tools/pob2/export/mod_stats.lua`: trade hashes reversed through `stat_descriptions.lua`, checked by PoB's StatDescriber); a mod they don't determine gets `stats: []` and is listed in `unresolvedStatIds`, never guessed. No RePoE. `npm run pob2:oracle` regenerates the reference oracles (needs a built core). `monster-stats.json` takes its per-level tables from PoB (`tools/pob2/export/monster-stats.lua`) and its map levels from the sourced input `packages/data/sources/monster-map-levels.json` (not PoB data). Non-PoB data is not part of `data:build`: the atlas tree comes from poe2db through `npm run build:atlas-tree -w @poe2/data` (newer official changes in `packages/data/sources/atlas-tree-patches.json`), `packages/data/trade2-stats.json` from `packages/data/scripts/fetch-trade2-stats.mjs`, monk gloves from `build-monk-gloves.mjs`. `mods`, `skills` and `mod-bases` have no builder in this repo.
- **`apps/web`**: Next.js **static export**; all user state is in `localStorage`. Data JSON is fetched at runtime via hooks in `src/lib/use*.ts`. Hand-written guide content (bosses, atlas, roadmap, strategies, meta builds) lives in `src/data/*.ts`, each row carrying a `SourceRef` with `asOfPatch`.
- **Browser PoB engine**: built in this repo from `packages/pob-calc` (`@poe2/pob-calc`, moved from `Demonad112/disco-pob-calc`): PoB2's Lua from `vendor/pob2` (a symlink inside the package) on patched PUC Lua 5.2 compiled to WebAssembly with emsdk. Its own README has the build, test and PoB2-bump steps; CI's `pob-calc` job (`.github/workflows/pob-calc-build.yml`, path-filtered) builds and tests it, and a `pob-calc-vX.Y.Z-N` tag publishes the release tarball (`pob-calc-release.yml`). `apps/web/scripts/fetch-pob-calc.mjs` downloads the release pinned in `apps/web/pob-calc.lock.json` at build time; `src/lib/usePobEngine.ts` runs it and core's `pob/engine.ts` applies the result. It refuses codes whose declared passive tree differs from the shipped data (`unsupportedTree`).
- **Data freshness guard**: `.github/workflows/freshness.yml` runs `scripts/pob2/freshness.mjs` daily (and on manual dispatch, never on PRs). It fails when a newer PathOfBuilding-PoE2 release exists than `PIN.json`, when `version.json` or `pob-calc.lock.json` disagree with `PIN.json`, or when GGG's patch-notes forum shows a newer letter patch than `CHECKED_GAME` in `apps/web/src/data/checkedGame.ts` (a newer hotfix, an unreadable source or a source older than `CHECKED_GAME` only warns, and the run summary then says the data could not be confirmed). After reviewing a new patch, bump `CHECKED_GAME`. The game half can't see 1.0 patches yet (that forum stopped at early access; `STATE.md` item 1), so it warns: check GGG's notes by hand until it has a feed.
- **Cloudflare Worker** (`apps/web/worker`): see `apps/web/AGENTS.md`.
- **`tools/userscript`**: browser userscript, copied into the site by `apps/web/scripts/copy-tools.mjs`.

### Patch and data versioning

- `NEXT_PUBLIC_*` variables are inlined at build time, so changing one needs a rebuild. `NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES` and `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` (in `apps/web/src/lib/constants.ts`; see README) are the patch-day switches.
- The tree check in `packages/core/src/tree/index.ts` (`checkTreeVersion`) marks a character stale if node ids are missing **or** the character's declared tree version differs from the data's `treeName`. When it is stale, keystones aren't trusted from the tree. Keep that gate whenever the tree data is touched.
- Bumping PoB2 or the data means regenerating `packages/data/generated`, `pob-calc.lock.json` and the reference fixtures together. The runbook, with the rules for accepting changed test results, is `docs/runbooks/pob-upgrade.md`; releasing and pinning the engine is `docs/runbooks/cloudflare.md` §1.
- The browser engine runs only while `pob-calc.lock.json` `pinCommit` equals `version.json` `pobCommit` (`engineMatchesData` in `apps/web/src/lib/pobEngineBrowser.ts`): moving the data to a new PoB2 turns it off until the engine is re-pinned.

### Tests

- Core golden tests (`packages/core/test/golden.test.ts`) pin a stable projection of `analyze()` output for a reference character and patched variants. See `packages/core/test/golden/README.md`. To update after an intended change: `npx vitest run -u` in `packages/core` (or `UPDATE_GOLDEN=1` for `gear-score-reference`), review the diff, and commit the `*.expected.json` files with the change. What counts as intended or a regression: `docs/runbooks/pob-upgrade.md`.
- Real PoB codes used as oracle inputs live under `packages/core/test/reference/<name>/`.
- Test names and comments use internal tracking codes (e.g. HG1, NI1, DATA-1, PB-5); search for the code to find related tests.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `Demonad112/POE-2-Companion`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `CONTEXT.md` (shared vocabulary) and `docs/adr/` (created with the first recorded decision), shared across all workspaces. See `docs/agents/domain.md`.

## PR Workflow

- **Agents don't run e2e (`playwright test`, any spec or subset) unless the owner asks for it in that session.** GitHub checks run the suite on every PR that changes code; wait for them, and if one fails, debug from the CI logs and push the fix. If only a local run can settle a failure, ask first.
- UI changes need a green e2e check on the PR before merging.

## Handoff Docs

- `STATE.md` is the one status file: current state, open work in priority order, settled decisions and finished batches. Update it in every PR, before merge. Delete a plan once it is finished and its open items are in `STATE.md`; git history is the archive.
- Implementation handoffs are organized by phase (Phase A/B/C...). Build each phase on its own branch and open a separate PR, stacking it on the previous phase's branch if that PR is not yet merged.
