# Handoff: PoB 1.0 upgrade, Batch 1 (what's left)

**Status (2026-12-14, 12:10 MT):** data, extractor, stat ids and test re-pins are done on `claude/pob-1-0-1` ([PR #50](https://github.com/Demonad112/POE-2-Companion/pull/50)). `npm run check` is green locally (core 1674, web 676, scripts 17 tests), and so are core goldens. **Left: e2e failures, the PR body, then merge, then #51.** User style: TLDR first, terse, peer tone. Stop at the step the user names.

Repo `Demonad112/POE-2-Companion`. Read first: `docs/plans/pob-1-0-upgrade.md` (Batch 1), `docs/plans/pob-1-0-upgrade-handoff.md` (state table, gotchas), `AGENTS.md`, `apps/web/AGENTS.md` (e2e conventions).

## Hard constraints (user-decided)
- PoE2 / PoB2 only. PoB2 v0.26.0 (`3d6df1a`) is the only data source: no RePoE, no poe2brain code or data (GPL; this repo is MIT).
- Core's TypeScript stays the calculator; the browser engine is the answer key.
- No 1.0 PoB code from the user yet: skip anything that needs one.
- Never guess stat ids or game values: leave `stats: []`, list in `unresolvedStatIds`.
- 21 life-regen mods stay unresolved (user chose this 2026-12-14; their per-second text floors, so the stored value isn't determined).
- Never force-push. Draft PRs.

## Done on the branch
- Extractor ported from UDC; `vendor/pob2/PIN.json` at 3d6df1a; data regenerated (tree `1_0`, 10 classes, 26 ascendancies, 38 keystones); engine gated on `pinCommit === pobCommit`; data-following tests and goldens re-pinned. Detail: `git log origin/main..claude/pob-1-0-1`.
- **Stat ids from PoB alone** (commit after `7b2b37d`): `tools/pob2/export/mod_stats.lua` reverses `tradeHashes` through `HashStats` over `stat_descriptions.lua` (plus radius-jewel extra stats), undoes value handlers to stored units (a value must be the *only* integer that displays as the shown number), and checks via PoB's `data.describeStats`. `build-mod-tiers-pob.mjs` has no RePoE or carry-over; rebuild is byte-identical offline. 3002/3070 resolve; 2998 identical to the old RePoE artifact, 225 differ only in stat order, 4 lose a hidden stat (`local_jewel_effect_base_radius` x3, `essence_buff_elemental_damage_taken_+%`; core doesn't use either). 68 unresolved, reasons printed by `npm run data:build`. Lua spec added in `tools/pob2/spec/export_spec.lua` (busted didn't install locally, so it was checked by hand against the export only).
- CI `check` fix: `pob2.test.mjs` used `vendor/pob2/` with a trailing slash, so `walk()` returned `IN.json` and the test thought vendor was synced.

## Left, in order
1. **E2E on #50.** CI's last run had `launch-hygiene.spec.ts:30` ("home names one patch: the hero and the status list agree (A3)") failing, and the other shards were cancelled. A previous session saw local failures in `damage-estimates` (calibrated case hidden for the 0.5 reference code, now an older tree), `launch-hygiene` (home reads "What works right now"), `item-builder` (builder off for a stale tree; `ItemBuilder.tsx` `staleReason` wrongly says an older 0.5 tree is "newer"), and `perf-import` (maybe local slowness). Push, let CI run all shards (`gh api .../actions/runs/{id}/rerun-failed-jobs` only if it's flaky), and fix the specs or the app wording. Don't skip or quarantine tests. The full-engine test in `pob-engine-browser.spec.ts` is skipped on purpose while engine ≠ data; say so in the PR.
2. **Rewrite the PR #50 body** (it's a WIP stub). Start it with the two attribution lines from the project. Cover the golden diff, the 68 unresolved ids (group them as above), the classStarts label change (the 54447/50986/44683 labels now read Witch/Duelist/Shadow), the class table kept in core with a test against `passive-tree.json` (a deviation from "derived from data"), and the engine mismatch gate.
3. `subscribe_pr_activity` on #50, get CI green, and merge only when the user says to.
4. **#51** (`claude/pob2-ci-cache`): retarget to `main` after #50 merges. In its `pob2-data` job, remove `REPOE_MODS` and the `mod-tiers.json` / `bases.json` path exclusions, so it compares all of `packages/data/generated`.
5. Update `docs/plans/pob-1-0-upgrade-handoff.md` (state table, the Batch 1 box, gotchas below) and mark `docs/plans/drop-repoe-handoff.md` done except #51's CI step.

## Gotchas
- Fast vendor setup: the container has the user's PoB fork clone at `/home/user/PathOfBuilding-PoE2` at 3d6df1a. Copy every path in `PIN.json` `files` from it into `vendor/pob2/`, then run `npm run pob2:verify`. That skips the ~15 min `pob2:sync`.
- `bash scripts/pob2/install-luajit.sh` takes ~3 min. A failed busted install (lua-term download) is fine.
- PoB's StatDescriber prints signed decimal ranges with `%d` (`+(0.5-0.8)` renders `+(0-0)`). `mod_stats.lua` accepts a same-shape render only in that case.
- Exporters run after headless `chdir`s into `vendor/pob2/src`: `dofile` other export files by `L.pob.root`, not a relative path.
- Oracles follow the engine lock, not PIN.json, until Batch 2. PoB 0.26 still ships `TreeData/0_5`.
- Web build for e2e parity: `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid npm run build -w @poe2/web`.

## After Batch 1
Batch 2 (engine `v0.26.0-1`, a public 1.0 fixture, decode deltas) starts from `docs/plans/pob-1-0-upgrade.md` and the repo handoff. Its own thread and branch.
