# Handoff: PoB 1.0 upgrade, Batch 1

**Status (2026-12-14, paused):** steps 1–4 are done on `claude/pob-1-0-1` (PR #50); `npm run check`, core coverage and the web build are green. E2E is not green yet: local failures on the 0.5 reference code in `damage-estimates` (calibrated case now hidden), `launch-hygiene` (home now reads "What works right now"), `item-builder` (builder off for a stale tree, and `ItemBuilder.tsx` `staleReason` wrongly says an older 0.5 tree is "newer"), and `perf-import` (maybe local slowness). The full suite was stopped at ~270/672. PR body not yet rewritten (draft in the session only). Data at 8c54a20; classes, re-pinned tests and goldens at e69562c and after. The repo handoff `docs/plans/pob-1-0-upgrade-handoff.md` has the state table and gotchas. Left: merge #50 when CI is green, then retarget #51 (`claude/pob2-ci-cache`) to `main`. Batch 2 starts from the repo handoff.

Repo `Demonad112/POE-2-Companion`. Branch **`claude/pob-1-0-1`**, WIP commit `477d11e` (pushed). Draft PR: https://github.com/Demonad112/POE-2-Companion/pull/50 (body is a WIP stub; rewrite it at the end).

Read first: `docs/plans/pob-1-0-upgrade.md` (Batch 1 steps 1–6), `docs/plans/pob-1-0-upgrade-handoff.md` (state and gotchas), `AGENTS.md` (the new "PoB2 data extractor" bullet).

Original user ask: run Batch 1. One branch and one draft PR. Subscribe to the PR, fix CI, merge when green. Then update the repo handoff (state table, checklist, new gotchas) and end with a short Batch 2 prompt plus suggestions. Use Explore agents on sonnet/haiku for searching. **Never guess stat ids or game values: leave them empty and list them.** User style: TLDR first, terse, peer tone.

## Done (in commit 477d11e; read `git show 477d11e --stat`)
- Ported from UDC (`Demonad112/upgraded-disco-companion`) into `tools/pob2/` (headless, snapshot, groups, groups_lib, export/*, spec/*), `scripts/pob2/` (sync, verify, run, lib, install-luajit.sh, tests) and `packages/data/scripts/` (build-mod-tiers-pob, build-pob-skills, build-skill-levels, build-tree-pob, build-monk-gloves, lib/). `serve.lua`, `bump.mjs` and utility-mods were not ported. Root scripts: `pob2:sync|verify|oracle|spec|run`, `data:build`, `test:scripts` (now part of `check`, and of the CI `check` job). Only `vendor/pob2/PIN.json` is committed; the rest of `vendor/pob2` is gitignored.
- **Validated:** at the old pin `7d6f530`, `npm run data:build` reproduced every committed artifact byte-for-byte except two: `skill-levels` (adds `levelRequirement` as `levels[i][4]`) and `version.json` (the artifact list). The old data has since been restored.
- PIN.json is now at **3d6df1a (v0.26.0, tree 1_0)**. `pob2:verify` is ok, and the testsImage digest and LuaJIT commit are unchanged (PoB's Dockerfile pins the same commit).
- 0.26 fixes:
  - `headless.lua` aliases `launch = __mainObject__`.
  - `export/bases.lua` writes by display name from `data.itemBasesByName` (PoB's default first), with `ids` and a top-level `renamed` map.
  - `lib/version.mjs` takes `--game-patch` / `POB2_GAME_PATCH` (default `1.0.0`) and adds `patchMatchesTree`. `POB_ARTIFACTS` no longer lists utility-mods.
  - `build-tree-pob.mjs` derives classes from `tree.classes`: a `classes` array is new in passive-tree.json, and `classStarts` labels each start node with the first class by integerId.
  - `build-mod-tiers-pob.mjs` takes stat ids from RePoE-fork (`--repoe`, default `https://repoe-fork.github.io/poe2/mods.min.json`, currently game 1.0.0.2.8200), else from the previous artifact. A mod neither source covers, or whose stats disagree with PoB's text, gets `stats: []` and goes in `unresolvedStatIds`. It also writes `bases.json` `renamed`.
- Engine gate:
  - `apps/web/src/lib/pobEngineBrowser.ts` adds `engineMatchesData()` (lock `pinCommit` === version.json `pobCommit`).
  - `usePobEngine.ts` gets a new status `mismatch`, checked before the tree check.
  - `EngineStatus.tsx` has `mismatchNotice()`, and `unsupportedNotice` now says "older" for an older tree.
  - `ItemBuilder.tsx` has the mismatch wording.
  - `SHIPPED_TREE` falls back to `1_0`, and `constants.ts` `CURRENT_PATCH` falls back to `1.0.0`.
  - Tests are in `engineTreeGate.test.ts` and `launch.test.ts`.
  - `e2e/pob-engine-browser.spec.ts` has a new test asserting the mismatch notice. The full-engine test is skipped while the engine and data commits differ; the two are mutually exclusive, so call this out in the PR.
- Core:
  - `gear/gem-levels.ts` adds `requiredCharacterLevel`, `gemLevelRequirementsOf`, and `requiredLevel` on each row.
  - `analyze` gets an option `gemLevelRequirements`. It is not wired in the web yet; `skill-levels.json` is already synced to public, so wiring it in `app/character/page.tsx` is optional.
  - `BaseCatalog.get` falls back to `renamed`. `offence/input.ts` types the 5th level field. `pb15.test.ts` has the new tests.
- Script tests are adapted:
  - vendor verification is conditional on whether `vendor/pob2` is synced.
  - Oracle `pinCommit` is compared with the **engine lock**, not PIN.
  - `data-stamp` adds `patchMatchesTree`.
- `dataSanity.test.ts` now:
  - allows `stats: []` only for ids in `unresolvedStatIds`, which must be under 10% of mods;
  - expects 10 classes in `classes`;
  - checks the `classes` ascendancies against `tree.ascendancies`.
- AGENTS.md and the `.claude/hooks/block-generated.mjs` message describe the in-repo extractor.

## 1.0 tree facts (from the export at 3d6df1a)
- 10 classes on 6 start nodes, by integerId: Witch, Ranger, Duelist, Shadow, Warrior, Sorceress, Huntress, Mercenary, Monk, Druid.
- `classStarts` labels by first integerId: 54447 Witch, 50459 Ranger, 50986 **Duelist**, 44683 **Shadow**, 47175 Warrior, 61525 Druid.
  - The old labels were Sorceress, Ranger, Mercenary, Monk, Warrior and Druid, so 3 labels change.
  - Decide whether that is acceptable. Check the web consumers of `classStarts` with an Explore agent. If it is not acceptable, prefer the class that already had the label.
- 26 ascendancies: Duelist has Master at Arms and Knight; Shadow has Assassin and Infiltrator.
- 38 keystones. Dance with Death is gone, and core `keystones/index.ts` already has rules for all six new ones.

## Next steps
1. Machine setup in a new container:
   - `bash scripts/pob2/install-luajit.sh` (about 3 min; the busted install failing is fine).
   - `POB2_SYNC_TMP=<scratch> npm run pob2:sync -- --commit 3d6df1a6600976d50131baa5698e606f31e51db5`. It is slow through the proxy (~15 min), so run it in the background, then `npm run pob2:verify`.
   - `npm run build -w @poe2/core`.
2. `npm run data:build`, then review the output:
   - unresolved count and mismatches;
   - added and removed mods;
   - bases, including `renamed` and de-duplicated names;
   - `version.json`, which must be `1.0.0@3d6df1a`, tree `1_0`, pobVersion `0.26.0`.

   `monk-gloves.json` is fetched from vaisest's monk-export branch. Regenerate it only if that source has 1.0 data, and say which it was. **List every unresolvedStatId in the PR and handoff; do not fill them by guessing.**
3. `health/class.ts`:
   - Add duelist (Master at Arms, Knight) and shadow (Assassin, Infiltrator).
   - Core has no I/O, so keep a table, but add a test that it equals `passive-tree.json` `classes`. This deviates from the plan's "derived from data": note it.
   - Web `constellationShapes.ts` `SHAPES` is `Record<BaseClass|'generic'>`. Give duelist and shadow the generic figure for now (do not invent art), and check that `constellationShapes.test.ts` still passes.
4. Re-pin tests that follow the data. The Explore report listed them; re-find them with an Explore agent (sonnet) using these names:
   - `tree.test.ts`: counts, ascendancy 22→26, node 30 Gathering Winds, the reference allocation of 123/114/9, and 44683.
   - `keystone-readers.test.ts:14` (33→38) and `bases.test.ts` (Soldier Greathelm and Ruby Ring values; read them from the new data, do not type them).
   - `data-provenance.test.ts:23`.
   - `golden.test.ts` `SHIPPED_DATA` (read it from version.json). Then run `npx vitest run -u` in packages/core and review the golden diff; `new-class-1-0` should flip from stale to current.
   - `league-line.test.ts` and `capabilities.test.ts`, where "1.0 is newer" flips.
   - `e2e/one-zero-notice.spec.ts`: it fakes `0_5`→`1_0`; repoint it to `1_1` (the plan puts this in Batch 3, but it breaks now).
   - `trade-query` and `ninja-legacy` base names.

   The 0.5 reference codes (`test/reference/ninja-default`, `pob2-own`) now read as an older tree. Expect the UI and e2e to show the "older passive tree" notice; check the e2e specs that use `mainCode` and `ownCode` (`apps/web/e2e/main-payload.ts`).
5. Run `npm run check`, `npm run test:coverage -w @poe2/core` (floors 90/75), and `npm run build -w @poe2/web` (needs `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` for e2e parity). Commit, push, rewrite the PR #50 body (golden diff explained, unresolved stat ids, classStarts label change, the deviations), then call `subscribe_pr_activity` (owner Demonad112, repo POE-2-Companion, pr 50), fix CI, and merge when green.
6. Update `docs/plans/pob-1-0-upgrade-handoff.md` (state table, Batch 1 checkbox, new gotchas below) in a docs-only PR (it skips CI). Then end the session with a Batch 2 prompt and suggestions.

## New gotchas to record in the repo handoff
- `pob2:sync` through the proxy takes 8–15 min. Set `POB2_SYNC_TMP` to scratch and run it in the background.
- PoB 0.26 `HeadlessWrapper` uses `__mainObject__` and `__callbackTable__`. `headless.lua` aliases `launch`.
- `classStarts` labels changed because classes are derived by integerId.
- Oracles follow the engine lock, not PIN.json, until Batch 2.
- RePoE-fork already has 1.0 data (`version.txt` 1.0.0.2.8200).
- PoB 0.26 still ships `TreeData/0_5`, so 0.5 codes still load in PoB.
- Suggestions for later: a CI job that runs sync, data:build and a diff in the testsImage; web wiring of `gemLevelRequirements`; duelist and shadow constellation art.

## Suggested skills
- `mattpocock-skills:tdd`, for the class-table and data-follow tests.
- `code-review` (medium) on the branch before merging.
- `mattpocock-skills:writing-for-agents`, if AGENTS.md needs further edits.
