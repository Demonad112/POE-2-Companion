# AGENTS.md

Instructions for coding agents working in this repository.

## Commands

Node 22+. npm workspaces: `@poe2/core` (packages/core), `@poe2/data` (packages/data, JSON only), `@poe2/pob-calc` (packages/pob-calc, the browser PoB engine), `@poe2/web` (apps/web).

```bash
npm ci
npm run dev                              # builds core, syncs data, then next dev
npm run check                            # typecheck + lint + all unit tests (CI's `check` job also runs coverage, `npm audit --omit=dev --audit-level=high` and `scripts/check-claude-setup.mjs`)
npm run test:coverage -w @poe2/core      # coverage floors: 90% statements / 75% branches; CI enforces, never lower them
npm run build -w @poe2/web               # static export to apps/web/out (+ CSP hashes)
npm run e2e -w @poe2/web -- --trace off  # Playwright smoke tests; CI runs these. Coding agents run them only when the owner asks (see PR Workflow)
npm run js-budget -w @poe2/web             # first-load JS (gzip) per page vs apps/web/js-budget.json; build first; `-- --update` resets it to today + 5%
bash scripts/preflight.sh                # every CI check except e2e and the PoB2 jobs, side by side, in 1–2 min; prints only failures
npm run test:scripts                     # node --test for the extractor and setup-check scripts (no Lua needed; part of `check`)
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
- E2E gotchas and test conventions are in `apps/web/AGENTS.md`; read it before running or writing e2e tests.

## Architecture

- **`packages/core`**: the analysis engine, pure TypeScript with no I/O. `src/analyze.ts` is the single entry point: it takes a character model (from a PoB code via `src/pob/`, or poe.ninja via `src/ninja/`) plus game data, and returns the whole report (defence, DPS, gear, gems, recommendations, reconciliation, warnings). **The web app must contain no analysis logic of its own**: put it in core and render the result.
- **`packages/data/generated`**: pre-generated game data (passive tree, mods, bases, skills, atlas tree, …) with `version.json` naming the game patch and PoB2 commit it came from. `apps/web/scripts/sync-data.mjs` only copies it into the site. Never edit it by hand.
- **PoB2 data extractor** (`scripts/pob2`, `tools/pob2`, `packages/data/scripts`): read `packages/data/AGENTS.md` before syncing PoB2, running `data:build` or changing an exporter. A mod stat id PoB2 doesn't determine is listed in `unresolvedStatIds`, never guessed.
- **`apps/web`**: Next.js **static export**; all user state is in `localStorage`. Data JSON is fetched at runtime via hooks in `src/lib/use*.ts`. Hand-written guide content (bosses, atlas, roadmap, strategies, meta builds) lives in `src/data/*.ts`, each row carrying a `SourceRef` with `asOfPatch`.
- **Browser PoB engine** (`packages/pob-calc`, used through `apps/web/src/lib/usePobEngine.ts` and core's `pob/engine.ts`): read `packages/pob-calc/AGENTS.md` before changing, releasing or pinning it.
- **Data freshness guard** (`.github/workflows/freshness.yml`): after reviewing a new game patch, bump `CHECKED_GAME` in `apps/web/src/data/checkedGame.ts`. Details: `packages/data/AGENTS.md`.
- **Cloudflare Worker** (`apps/web/worker`): see `apps/web/AGENTS.md`.

### Patch and data versioning

- `NEXT_PUBLIC_*` variables are inlined at build time, so changing one needs a rebuild. `NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES` and `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` (in `apps/web/src/lib/constants.ts`; see README) are the patch-day switches.
- The tree check in `packages/core/src/tree/index.ts` (`checkTreeVersion`) marks a character stale if node ids are missing **or** the character's declared tree version differs from the data's `treeName`. When it is stale, keystones aren't trusted from the tree. Keep that gate whenever the tree data is touched.
- Bumping PoB2 or the data means regenerating `packages/data/generated`, `pob-calc.lock.json` and the reference fixtures together. The runbook, with the rules for accepting changed test results, is `docs/runbooks/pob-upgrade.md`; releasing and pinning the engine is `docs/runbooks/cloudflare.md` §1.
- The browser engine runs only while `pob-calc.lock.json` `pinCommit` equals `version.json` `pobCommit` (`engineMatchesData` in `apps/web/src/lib/pobEngineBrowser.ts`): moving the data to a new PoB2 turns it off until the engine is re-pinned.

### Tests

- Core golden tests: read `packages/core/AGENTS.md` before updating any `*.expected.json`.
- Real PoB codes used as oracle inputs live under `packages/core/test/reference/<name>/`.
- Test names and comments use internal tracking codes (e.g. HG1, NI1, DATA-1, PB-5); search for the code to find related tests.

## Issues and vocabulary

- Issues live in GitHub Issues; labels and commands are in `docs/agents/`. Use the terms in `CONTEXT.md`.

## PR Workflow

- **Agents don't run e2e (`playwright test`, any spec or subset) unless the owner asks for it in that session.** GitHub checks run the suite on every PR that changes code; wait for them, and if one fails, debug from the CI logs and push the fix. If only a local run can settle a failure, ask first.
- UI changes need a green e2e check on the PR before merging.

- Docs-only PRs (only `*.md` or `docs/**`) start no checks. No checks there means nothing to wait for, not a failure.
- In cloud sessions `gh pr` and `gh issue` get a 403 (GitHub's GraphQL API is blocked). Use `gh api repos/Demonad112/POE-2-Companion/...` or the GitHub tools; checks are at `commits/<sha>/check-runs`.

## Cloud sessions

- `scripts/cloud/setup.sh` is the environment's setup script. Its result is cached for about two days, so if `node_modules` is missing or `package-lock.json` has changed since, run `npm ci`.

## Claude Code helpers

Agents in `.claude/agents/`. They report and never fix, push or merge.

| When | Use |
|---|---|
| Before pushing code | `preflight-runner` (runs `scripts/preflight.sh`; keep that script in step with `ci.yml`) |
| After a UI change | `phone-ui-checker` |
| Before opening a PR | `site-rules-reviewer` |
| A check is red | `ci-failure-finder` |

Don't run `preflight-runner` and `phone-ui-checker` at the same time: both can rebuild `apps/web/out`.

The Stop hook `.claude/hooks/quick-check.mjs` sends Claude back while changed code in `apps/` or `packages/` fails typecheck or lint. It takes about 25 seconds, and nothing when the code hasn't changed since the last pass.

## Lessons

When the owner rejects work or corrects you, a check goes red because of your change, or a reviewer finds a repeatable mistake, fix the cause in the same PR:

1. **A machine can catch it:** add a lint rule, a test, or a check in `scripts/check-claude-setup.mjs`. Show that it fails on the old commit and passes on the fix.
2. **It can't:** add a dated line under "On trial" below, 10 at most. After 30 days ask the owner to keep or drop it.
3. **It was a one-off** (a taste call, a changed scope, a typo): add nothing.

For 1 and 2, put `Lesson: <mistake> -> <check or rule>` on its own line in the commit body. `git log --grep '^Lesson:'` is the record. Keep it neutral, because this repo is public: no session links, private details or quotes from the owner.

Once 5 are newer than the last `Lesson-audit:` commit, offer the owner an audit: a separate agent checks each against its commit, and the owner keeps or drops it.

On trial: none.

## Handoff Docs

- `STATE.md` is the one status file: current state, open work in priority order, settled decisions and finished batches. Update it in every PR, before merge. Delete a plan once it is finished and its open items are in `STATE.md`; git history is the archive.
- Planned work is split into batches in `docs/plans/master-plan.md`, with its own rules for every batch. One batch, one branch, one PR; stack it on the previous batch's branch only if that PR is not merged yet.
