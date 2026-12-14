# Handoff: PoE2 1.0 / PoB2 0.26.0 upgrade

Plan: `docs/plans/pob-1-0-upgrade.md`. State as of 2026-12-14. Update this file at the end of every batch.

## State

| Piece | Value | Target |
|---|---|---|
| Generated data (`packages/data/generated/version.json`) | **done**: PoB2 0.26.0 `3d6df1a`, game 1.0.0, tree `1_0` (PR #50) | PoB2 0.26.0 `3d6df1a`, game 1.0.0, tree `1_0` |
| Engine lock (`apps/web/pob-calc.lock.json`) | `v0.23.1-1` / `7d6f530` | `v0.26.0-1` / `3d6df1a` |
| `disco-pob-calc` `main` | `vendor/pob2` at v0.25.0 `9a094f8`, latest tag `v0.23.1-1` | `3d6df1a`, tag `v0.26.0-1` |
| Extractor | **done**: in this repo (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`), PIN `3d6df1a` | ported to this repo (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`) |
| Oracle-era data for accuracy tests | `packages/core/test/reference/oracle-data-7d6f530/` (0.5 data, gzipped) | deleted once the oracles run on the 1.0 engine |
| Live line on the site | 1.0 (`LIVE_PATCH` defaults to the data's 1.0.0): 0.5 meta builds demoted | unchanged; Batch 4 sets `NEXT_PUBLIC_LEAGUES` |
| 1.0 reference code | none (`packages/core/test/reference/pob2-1-0/` holds a README) | a public 1.0 code in Batch 2; the user's code added later as a second fixture |
| `ONE_ZERO_CONFIRMED` | empty | confirmed checks only |
| PoB fork `Demonad112/PathOfBuilding-PoE2` | `dev` = upstream v0.26.0 | no change needed |

## Batches

- [x] Batch 0: plan and handoff. The TypeScript core stays the calculator, PoB2 is the only PoB data source, and the repo stays MIT.
- [x] Batch 1: extractor in-repo, regenerate PoB-derived data at 0.26.0, pin core class tables against generated data, derive mod stat ids from PoB2, gate the browser engine on `pinCommit === pobCommit` (PR #50).
- [ ] Batch 2: engine bump and `v0.26.0-1` tag (Claude may push the tag), a public 1.0 fixture as the PoB answer key, 1.0 decode deltas. Also: delete `test/reference/oracle-data-7d6f530/` and point `offence-accuracy.test.ts` back at `packages/data/generated` (its guard test fails when the lock moves); drop `KNOWN_DATA_GAPS` in `tree.test.ts` once the 0.5 codes are legacy fixtures; un-skip the full-engine e2e test.
- [ ] Batch 3: port the 0.26 mechanics from PoB's Calc*.lua into core's TypeScript, renamed and removed gems, hand tables, capability confirmation. Also: Brutality I/II 1.0 stats (`non_skill_base_all_damage_%_to_gain_as_physical`, `support_steel_infusion_elemental_damage_+%_final`) are unmapped; a "legacy roll" match for 0.5 rolls outside 1.0 ranges (today they are text only, drop out of the item score and skip dead-stat and upgrade advice); wire `gemLevelRequirements` in `app/character/page.tsx`; Duelist and Shadow constellation art.
- [ ] Batch 4: Workers Builds patch-day variables (confirm first), non-PoB data, guide content.

## Batch 2 progress

- [Companion PR #53](https://github.com/Demonad112/POE-2-Companion/pull/53) reads the 0.26 save fields and validates all three weapon-set allocations. The full browser check still depends on the new engine pin and a public 1.0 code.
- [Engine PR #33](https://github.com/Demonad112/disco-pob-calc/pull/33) pins PoB2 0.26.0, regenerates the extracted data and updates the legacy parity oracle. The native engine matched the LuaJIT snapshot and all 21 skill-group rows. Corpus regeneration was paused after the real exports were re-saved. Resume with `node scripts/make-corpus.mjs` in the engine repo and recheck the pinned expectations.
- The engine CI failed five upstream specs at `3d6df1a`: Fox Idol bonding, two Darkness Enthroned import checks, Corrupting Blood, and Flame Breath. Resolve the engine release blocker before marking either draft ready. [Engine CI](https://github.com/Demonad112/disco-pob-calc/actions/runs/49371647550) · [Upstream CI](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/actions/runs/49241882798)
- The user supplied the raw PoB export in the Codex chat and [its Solved Exile source](https://app.solvedexile.com/b/yus9tur). Verify it declares a 1.0 tree, save the export as `packages/core/test/reference/pob2-1-0/code.txt`, and generate its oracles with `npm run pob2:oracle`. Then repin the released engine and run the full browser test before merging.

## Where things are

- Extractor source to port (read-only; clone with `git clone --depth 5 https://github.com/Demonad112/upgraded-disco-companion`):
  - `tools/pob2/{headless,snapshot,groups,groups_lib,serve}.lua`, `tools/pob2/export/{bases,constants,lib,mods,skill-levels,skills,tree}.lua`
  - `scripts/pob2/{sync,verify,bump,run,lib}.mjs`, `install-luajit.sh`, plus tests
  - `packages/data/scripts/build-{mod-tiers-pob,pob-skills,skill-levels,tree-pob,monk-gloves,utility-mods}.mjs`, `lib/version.mjs`
  - `vendor/pob2/PIN.json` (format; includes the pinned `testsImage` digest)
- Engine bump procedure: `disco-pob-calc` README, "Bump PoB2". Its step 4 refers to UDC's `pob2:oracle`; after Batch 1 use this repo's.
- PoB 0.23.1 → 0.26.0 deltas: the plan's "PoB delta" section. PoB changelog: `changelog.txt` in the fork, sections 0.24.0 to 0.26.0.

## Gotchas

- poe2brain is GPL-3.0-only. Use PoB2 (MIT) as the sole source for this upgrade.
- The PoB fork checkout in a session is shallow (60 commits). To diff against the old pin: `git fetch origin 7d6f530cbdab20389ff8bc6ba97a37ac27f74e41 --depth=1`, then `git diff 7d6f530cbdab20389ff8bc6ba97a37ac27f74e41 HEAD -- <path>`. `--shallow-exclude` fails through the proxy.
- `gh api` only reaches repos attached to the session. Attach `disco-pob-calc` with `add_repo` before reading its releases or pushing. Plain `git clone` of public repos works without attaching.
- Cloud containers have Docker but no LuaJIT. `install-luajit.sh` builds it from source at PoB's pinned commit (distro LuaJIT can't parse `+=`).
- 0.26 bases are keyed by metadata id and names repeat. Never key anything by base name without de-duplicating it.
- The 0.5 reference codes stay useful as legacy-line fixtures, but once the data is `1_0` their tree check reads stale. That is correct, not a regression.
- Docs-only PRs skip CI (`paths-ignore` in `.github/workflows/ci.yml`).
- Use Explore agents with `model: sonnet` or `haiku` for searching, and keep the main model for design and review.
- `pob2:sync` through the proxy takes 8–15 min. Set `POB2_SYNC_TMP` to scratch and run it in the background.
- PoB 0.26 `HeadlessWrapper` uses `__mainObject__` and `__callbackTable__`; `headless.lua` aliases `launch`.
- `classStarts` labels each start node with the first class by integerId, so three labels changed in 1.0: 50986 Duelist, 44683 Shadow, 54447 Witch.
- PoB's `classes` table lists Abyssal Lich under Witch, but no tree node names it (it uses the Lich wheel): 27 class ascendancies, 26 wheels.
- Oracles and `offence-accuracy` follow the engine lock, not PIN.json, until Batch 2.
- Mod stat ids come from pinned PoB2. The exporter leaves 68 mods with `stats: []` and logs their reasons during `npm run data:build`. This includes 21 flat life-regen mods whose displayed per-second text loses precision.
- The build verifies the vendored files against the pin before exporting. Exported hybrid stat groups follow PoB's displayed line order, and legacy base names use their canonical base's spawn tags.
- PoB's StatDescriber prints signed decimal ranges with `%d`. The exporter permits a same-shape render specifically for that truncation. Export scripts run from `vendor/pob2/src`; load other exporters from `L.pob.root`.
- If a PoB checkout has the pinned commit, copy the files listed in `vendor/pob2/PIN.json` from that revision and run `npm run pob2:verify` to avoid a full sync.
- After #50 merges, retarget #51 to `main` and let its `pob2-data` job compare the full generated directory. See `drop-repoe-handoff.md`.
- PoB 0.26 still ships `TreeData/0_5`, so 0.5 codes still load in PoB.
- `LIVE_PATCH` defaults to the data's `gameVersion`, so a data bump moves the site's live line by itself.
- `gear-score-reference.test.ts` goldens update with `UPDATE_GOLDEN=1`, not `-u` (the worker's argv has no `-u`).
- Local e2e in a cloud container: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to the installed Chromium path. Build with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` for import fixtures.
