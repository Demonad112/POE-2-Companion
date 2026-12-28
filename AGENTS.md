# AGENTS.md

Instructions for coding agents working in this repository.

## Never break

- Never change saved ids (progress, quests, Atlas, Character), the storage key `poe2-endgame-companion:v1` or its format: saves live only in players' browsers.
- Never skip or loosen a test, budget or rule to make something pass.
- Never edit `vendor/pob2`. Game mechanics come from pinned PoB2 alone: no RePoE, no GPL code.
- Never mark a guide row `confirmed` without a source that says it; rows that aren't confirmed stay hidden.
- Never turn on poe.ninja import, or add console import or trade wording.
- This repo is public: no session links, private details or model names in commits, PRs or files.

## Commands

Node 22+. npm workspaces: `@poe2/core` (packages/core), `@poe2/data` (packages/data, JSON only), `@poe2/pob-calc` (packages/pob-calc, the browser PoB engine), `@poe2/web` (apps/web).

```bash
npm ci
npm run dev                              # builds core, syncs data, copies the userscript, fetches the pinned PoB engine (network the first time), then next dev
npm run check                            # typecheck + lint + all unit tests (CI's `check` job also runs coverage, `npm audit --omit=dev --audit-level=high` and `scripts/check-claude-setup.mjs`)
npm run test:coverage -w @poe2/core      # coverage floors: 90% statements / 75% branches; CI enforces, never lower them
npm run build -w @poe2/web               # static export to apps/web/out (+ CSP hashes)
npm run e2e -w @poe2/web -- --trace off  # Playwright smoke tests; CI runs these (see PR Workflow)
npm run js-budget -w @poe2/web             # first-load JS (gzip) per page vs apps/web/js-budget.json; build first; `-- --update` resets it to today + 5%
bash scripts/preflight.sh                # every CI check except e2e and the PoB2 jobs, side by side, in 1–2 min; prints only failures
npm run test:scripts                     # node --test for the extractor and setup-check scripts (no Lua needed; part of `check`)
npm run build -w @poe2/pob-calc          # browser PoB engine: native + wasm (emsdk) + packs; tests and specs in packages/pob-calc/README.md (not part of `check`)
```

Single tests:

```bash
npx vitest run test/tree-version-check.test.ts          # from packages/core; apps/web works the same way with its own test files
npx vitest run -t "name substring"
node --test scripts/ci-gate.test.mjs                   # a script test, from the repo root
```

Gotchas:
- `apps/web` resolves `@poe2/core` to its built `dist/`. Typechecking or testing web on a fresh checkout or after core changes needs `npm run build -w @poe2/core` first (root `typecheck` and web `prebuild` do this).
- E2E gotchas and test conventions are in `apps/web/AGENTS.md`; read it before running or writing e2e tests.

## Architecture

- **`packages/core`**: the analysis engine, pure TypeScript with no I/O. `src/analyze.ts` is the single entry point: it takes a character model (from a PoB code via `src/pob/`, or poe.ninja via `src/ninja/`) plus game data, and returns the whole report (defence, DPS, gear, gems, recommendations, reconciliation, warnings). **The web app must contain no analysis logic of its own**: put it in core and render the result. Read `packages/core/AGENTS.md` before changing the passive tree check or tree data.
- **`packages/data/generated`**: pre-generated game data (passive tree, mods, bases, skills, atlas tree, …) with `version.json` naming the game patch and PoB2 commit it came from. `apps/web/scripts/sync-data.mjs` only copies it into the site. Never edit it by hand.
- **PoB2 data extractor** (`scripts/pob2`, `tools/pob2`, `packages/data/scripts`): read `packages/data/AGENTS.md` before syncing PoB2, running `data:build`, bumping the data or changing an exporter. A mod stat id PoB2 doesn't determine is listed in `unresolvedStatIds`, never guessed.
- **`apps/web`**: Next.js **static export**; all user state is in `localStorage`. Data JSON is fetched at runtime via hooks in `src/lib/use*.ts`. Hand-written guide content (bosses, atlas, roadmap, strategies, meta builds) lives in `src/data/*.ts`, each row carrying a `SourceRef` with `asOfPatch`. Read `apps/web/AGENTS.md` before changing a `NEXT_PUBLIC_*` variable or a patch-day switch.
- **Browser PoB engine** (`packages/pob-calc`, used through `apps/web/src/lib/usePobEngine.ts` and core's `pob/engine.ts`): read `packages/pob-calc/AGENTS.md` before changing, releasing or pinning it.
- **Data freshness guard** (`.github/workflows/freshness.yml`): after reviewing a new game patch, bump `CHECKED_GAME` in `apps/web/src/data/checkedGame.ts`. Details: `packages/data/AGENTS.md`.
- **Cloudflare Worker** (`apps/web/worker`): see `apps/web/AGENTS.md`.

### Tests

- Core golden tests: read `packages/core/AGENTS.md` before updating any `*.expected.json`.
- Real PoB codes used as oracle inputs live under `packages/core/test/reference/<name>/`.
- Test names and comments use internal tracking codes (e.g. HG1, NI1, DATA-1, PB-5); search for the code to find related tests.

## Rules for every change

- First read the "Now", "Open work" and "Blockers" sections of `STATE.md` and the files in `docs/state/`. Before changing behavior, also read its "Settled" section; for UI work also `apps/web/AGENTS.md`, `apps/web/DESIGN.md` and `apps/web/TASTE.md`.
- Write the failing test first for each fix.
- Match the style of the file you edit; keep a comment only when it explains why.
- Ask the owner first: a new dependency, a new engine release, a CI change, or removing anything a player can see that the task doesn't name.
- Don't reopen a settled decision in `STATE.md` without new evidence.
- After a merge that changes the site, check the live site at 390 px and desktop width.

## Done

- Code change: `bash scripts/preflight.sh` passes on the final code before you push, and `ci-gate` is green on the PR. A change to docs only (`*.md`, `docs/**`, `LICENSE`) needs no preflight.
- Run preflight in the main session, not while `phone-ui-checker` is running (both can rebuild `apps/web/out`). Keep it in step with `ci.yml`.
- It doesn't run e2e, `pob2-data` or `pob-calc`. CI runs the last two when a change touches the paths in the `changes` job of `ci.yml`, which include `package.json`, `package-lock.json` and the workflows.
- Say what you didn't verify.

## Issues and vocabulary

- Issues live in GitHub Issues; labels and commands are in `docs/agents/issue-tracker.md`. Use the terms in `CONTEXT.md`.

## PR Workflow

- **Agents don't run e2e (`playwright test`, any spec or subset) unless the owner asks for it in that session.** GitHub checks run the suite on every PR that changes code; wait for them, and if one fails, debug from the CI logs and push the fix. If only a local run can settle a failure, ask first. Claude Code also prompts before an e2e command.
- UI changes need a green e2e check on the PR before merging.

- `ci-gate` is the one check to require. It reports on every PR and fails if any CI job failed, was cancelled or was skipped without reason. A docs-only PR (only `*.md`, `docs/**` or `LICENSE`) skips the other jobs and still gets `ci-gate`.
- In cloud sessions `gh pr` and `gh issue` get a 403 (GitHub's GraphQL API is blocked). Use `gh api repos/Demonad112/POE-2-Companion/...` or the GitHub tools; checks are at `commits/<sha>/check-runs`.

## Cloud sessions

- `scripts/cloud/setup.sh` is the environment's setup script. Its result is cached for about two days, so if `node_modules` is missing or `package-lock.json` has changed since, run `npm ci`.

## Claude Code helpers

Agents in `.claude/agents/`. They report and never fix, push or merge.

| When | Use |
|---|---|
| After a UI change | `phone-ui-checker` |
| Before opening a PR | `site-rules-reviewer` |
| A check is red | `ci-failure-finder` |

Skill `page-audit` (`.claude/skills/`): audits one page as a first-time player on phone and desktop; read-only for site code.

The SessionStart hook `.claude/hooks/session-summary.mjs` lists the open PRs, their files and overlaps with the current branch.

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

- `STATE.md` is the one status file: current state, open work in priority order, settled decisions and finished batches.
- Don't edit `STATE.md` in a feature PR. Before merge, add one new file in `docs/state/` (format in its README). Read those files along with `STATE.md`.
- Delete a plan once it is finished and its open items are in `STATE.md` or a fragment; git history is the archive.
- Plans live in `docs/plans/`. Planned work is split into batches: one batch, one branch, one PR; stack it on the previous batch's branch only if that PR is not merged yet.
