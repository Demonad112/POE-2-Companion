# PoE2 1.0 / PoB2 0.26.0 upgrade plan for character analysis

Handoff and live state: `docs/plans/pob-1-0-upgrade-handoff.md`. Written 2026-12-14, revised the same day.

## Context

PoE2 1.0 launched 2026-12-11. PoB2 went 0.23.1 → 0.24 → 0.25 (1.0 tree, weapon set 3) → **0.26.0 (`3d6df1a6600976d50131baa5698e606f31e51db5`, 2026-12-14)**. The user's PoB fork `dev` already equals upstream v0.26.0, so that repo needs no changes. The site's analysis still runs on 0.5:

| Piece | Now | Target |
|---|---|---|
| `packages/data/generated/*` | PoB2 0.23.1 `7d6f530`, game 0.5.5, tree `0_5` (6 class starts, 22 ascendancies) | PoB2 0.26.0, game 1.0, tree `1_0` (10 classes incl. Duelist/Shadow, 26 ascendancies) |
| Browser engine (`apps/web/pob-calc.lock.json`) | `disco-pob-calc` `v0.23.1-1` | `v0.26.0-1` (engine `main` is already at PoB 0.25.0 `9a094f8`, untagged) |
| Oracle fixtures (`packages/core/test/reference/*`) | 0.5 codes + 0.23.1 oracle; `pob2-1-0/` is an empty slot | public 1.0 code now, user's code later + 0.26.0 oracle |
| Core gate `ONE_ZERO_CONFIRMED` (`src/capabilities.ts`) | empty → a 1.0 character reads "not yet" on every check | filled per check once core matches the 1.0 fixture's PoB values |

Effect today: a 1.0 code is flagged stale by `checkTreeVersion`, the engine refuses it (`unsupportedTree`), and the capability notice says nothing works. Core already has a lot of 1.0 logic written against PoB 0.25.0 (weapon set 3 slots 17/18, Runic Ward pool, Fully Broken 25%, Critical Weakness, Withered 5% DoT taken, `LeechRateTotal`, 1.0 keystone rules), so this is mostly **data + engine + fixtures + the 0.25→0.26 delta**, not a rewrite.

Second blocker: **the data extractor lives in the old `Demonad112/upgraded-disco-companion` (UDC) repo** (`tools/pob2/**/*.lua`, `scripts/pob2/*.mjs`, `packages/data/scripts/build-*.mjs`, ~2k lines; LuaJIT built from source or PoB's Docker tests image) and breaks on 0.26:
- `Data/Bases/*.lua` keys `itemBases` by metadata id now (names repeat; `data.itemBasesByName`, `data.renamedBases` from `RenamedBases_1_0.lua`, e.g. Armoured Vest → Adorned Coat).
- `build-mod-tiers-pob.mjs` carries stat ids over from the previous file and fails on ~172 new mods (ModItem +149/−27, ModJewel +23/−2).
- `build-tree-pob.mjs` hardcodes 6 `CLASS_STARTS`; `lib/version.mjs` hardcodes `GAME_PATCH='0.5.5'` and its prefix check rejects `1_0`.
- 0.26 `HeadlessWrapper.lua` changed (globals `__mainObject__`/`__callbackTable__`, `dofile("_SimpleGraphic.def.lua")`).

## Decisions (user-approved, 2026-12-14)
- **Core's TypeScript stays the calculator.** The browser PoB engine is the answer key that core is tested against, not the primary source of numbers. 0.26 mechanics are ported into `packages/core`.
- **PoB2 v0.26.0 (`3d6df1a`) is the only data and reference source.** No RePoE2, no poe2brain data or code. poe2brain is GPL-3.0-only; this repo stays **MIT**, so nothing is copied from GPL sources.
- **Port the PoB-derived extractor into POE-2-Companion.** `vendor/pob2` is fetched by `pob2:sync` into a gitignored dir; only `vendor/pob2/PIN.json` is committed.
- **Build without the user's 1.0 code for now.** Batch 2 pins a public 1.0 PoB code (source URL and date recorded in the fixture README) as the first reference. The user's own code is added as a second fixture when they paste it.
- **Batch 2 may push the `v0.26.0-1` tag** on disco-pob-calc itself.
- Pin target everywhere: PoB2 release tag **v0.26.0 = `3d6df1a`** (engine rule: release tag, never `dev`).

## PoB delta 0.23.1 → 0.26.0 that touches the site
- **XML:** `<Items>`/`<ItemSet>` `weaponSet="1|2|3"` replaces `useSecondWeaponSet` (core handles); `<Skill set1/set2/set3>` now always written (core infers set 3 from slot name only); `<Skill removed="true">` tombstones; new `<ItemSet><RuneSlot slotName runeName>`; slot names `Prospero's Coin 1/2`, `Weapon 1/2 Set 3 Jewel Socket N`, character rune slots (`Helmet Rune #1`, `Body Armour Rune #1/#2`, `Gloves Rune #1`, `Boots Rune #1`); `<Slot note>`, `<Gem note>`; `<Spec><Overrides><VariantOverride nodeId effectId>` (multiple-choice nodes); `<AttributeOverride><other>`; `<WeaponSetN nodes>` now actually written; `<ConfigSet><CustomModifierBlock>`; item text `Base Type Id:` line, `Runic Ward:` defence line, `Selected Variant Group`/`Selected Base Variant`.
- **PlayerStats:** added `sharedGuardAbsorb` (Guard), `Nightguard`/`ReservedNightguard` (renamed from `Darkness`/`ReservedDarkness`), `Ward*` regen/cost set, `DecayInflictedTotal`/`DecayUptimeRatio`, `ESPercentCost`, `*LeechAmountTotal`/`*LeechDuration`; removed `MirageDPS`, `MirageBurningGroundDPS`, `MirageCausticGroundDPS`.
- **Mechanics:** Guard = min(GuardAbsorbLimit, 2×Life or ES), absorbs before ES/Ward/Life; Runic Ward has regen/cost, no recharge delay, hits go Guard → ES → Ward → Life; Critical Weakness +1% flat per stack, max 10; Inevitable crits reroll loop (−50% per reroll); Decay debuff; Block = round((base+BASE)×(1+INC)×MORE), spell block starts from BlockChance; leech reworked (amount/duration, base duration 1 s); bleed 900→1800 %/min, bleed duration 5→8 (player 5), poison 2→4 s, ignite 4→5 s; impale max 20; jewel radius multiplier 1.2→0.84; trap limit `TrapBaseLimit=5`. Unchanged: resist cap 90 hard/75 default, armour ratio 10, evade/deflect caps 95, ES delay 4 s.
- **Tree 1_0:** 5422 nodes, 1322 notables, 38 keystones (−Dance with Death; +Arcane Archery, Embrace the Night, Emergency Aid, Indomitable Will, Trarthan Ingenuity, Withering Disintegration), 66 jewel sockets, attribute nodes Str/Dex/Int only; Duelist (Master at Arms, Knight), Shadow (Assassin, Infiltrator).
- **Gems:** 966 → 1243; removed Fire/Cold/Lightning Penetration (→ Elemental Penetration), Galvanic Shards, Shockburst Rounds, Catharsis; renames incl. Mirage Archer → Projected Mirage, Brutality III → Pure Brutality, Overcharge → Overamplification, Darkness → Nightguard.

## Batches

Every batch: its own thread, branch `claude/pob-1-0-<n>` from latest `main` (stack only if the previous PR is unmerged), one draft PR, `subscribe_pr_activity`, fix CI until green, merge, then update `docs/plans/pob-1-0-upgrade-handoff.md`. Budget ≤ ~200k tokens per batch.

### Batch 1: Extractor in-repo, regenerate PoB-derived data at 0.26.0
1. Port from UDC: `tools/pob2/{headless,snapshot,groups,groups_lib}.lua`, `tools/pob2/export/*.lua`, `scripts/pob2/{sync,verify,run,lib}.mjs` + `install-luajit.sh` + their tests, `packages/data/scripts/{build-mod-tiers-pob,build-pob-skills,build-skill-levels,build-tree-pob,build-monk-gloves}.mjs` + `lib/`. Root scripts `pob2:sync`, `pob2:verify`, `pob2:oracle`, `data:build`. Gitignore `vendor/pob2/**` except `PIN.json`. Update AGENTS.md (extractor now in-repo) and `.claude/hooks/block-generated.mjs` message. UDC is MIT and the user's own repo.
2. 0.26 fixes: `headless.lua` for the new wrapper; `bases.lua` emits by `b.name`, de-dupes same-name bases, applies `data.renamedBases`; class starts derived from `tree.classes`; `GAME_PATCH` from a flag (`1.0.0` unless PoB names another string) and the version check accepts `1_0`.
3. Stat ids for new mods **from PoB only**: reverse `tradeHashes` through PoB's `HashStats` and `stat_descriptions.lua`, including the radius-jewel variants. Recover a stored value only when exactly one integer produces the observed text, then verify the result with PoB's StatDescriber. Anything still unresolved gets `stats: []` and is listed in `unresolvedStatIds`, never guessed. Make `gear/tiers.ts` / `gear/analyze.ts` tolerate empty `stats`.
4. `install-luajit.sh`, `pob2:sync -- --commit 3d6df1a…`, regenerate `passive-tree.json`, `mod-tiers.json`, `bases.json`, `pob-skills.json`, `skill-levels.json` (now carries `levelRequirement`: use it in `gear/gem-levels.ts`), `monk-gloves.json` if its source has 1.0 data, `version.json` (`gameVersion 1.0.0`, `treeVersion 1_0`, `pobVersion 0.26.0`, `dataRevision 1.0.0@3d6df1a`).
5. Core tables that follow the data: `health/class.ts` ascendancies derived from `passive-tree.json` instead of the hand table; keystone `RULES` checked against the 38 1.0 keystones (drop Dance with Death, add Emergency Aid / Indomitable Will and the other new ones); `tree.test.ts` counts; web `dataSanity.test.ts`; `golden.test.ts` `dataRevision`; goldens re-pinned with `vitest -u` and the diff reviewed (`new-class-1-0` should flip from stale to current).
6. Engine safety while it's still 0.23.1: gate the browser engine on `lock.pinCommit === version.pobCommit` in `usePobEngine.ts`, so a data/engine mismatch turns the engine off instead of computing a 1.0 code on 0.23.1 PoB. `constants.ts` `CURRENT_PATCH` fallback → `1.0.0`.

### Batch 2: PoB answer key (engine 0.26.0, 1.0 fixture) and 1.0 decode deltas
1. Fixture: pick a public 1.0 PoB code (pobb.in / poe.ninja; prefer one that exercises Guard or Runic Ward and weapon set 3). Commit it to `test/reference/pob2-1-0/code.txt` with source URL and date in the README. Run `pob2:oracle` to pin its PoB 0.26.0 PlayerStats; these are the expected values core is tested against. The user's code is added later as a second fixture the same way.
2. disco-pob-calc (`add_repo` with push): bump `vendor/pob2` 9a094f8 → 3d6df1a per its README "Bump PoB2"; fix new Lua constructs (`native/patches/`) and parity diffs; oracle fixture from Companion's `pob2:oracle`; `npm run extract`; merge when CI green; push tag `v0.26.0-1` and wait for the release job.
3. Companion: `node apps/web/scripts/fetch-pob-calc.mjs --update v0.26.0-1`; `pob2:oracle` for every reference (move the 0.5 codes to legacy fixtures if their tree no longer loads); update `pob2-oracle`, `pob2-groups-oracle`, `pob-engine` tests and `e2e/pob-engine-browser.spec.ts` to the 1.0 code (must pass, not skip).
4. Decode deltas in `pob/snapshot.ts`/`to-model.ts`/`items.ts`: read `set3`; skip `removed="true"` skill groups; `RuneSlot` and character rune slots; Prospero's Coin slots; `Base Type Id:` and `Runic Ward:` item lines; `VariantOverride`; new PlayerStats (`sharedGuardAbsorb`, `Nightguard`, `Ward*`, `Decay*`) with `Darkness` → `Nightguard` back-fill like `LeechRate` in `pob/export.ts`; drop `Mirage*` expectations.

### Batch 3: Port 0.26 mechanics into the TypeScript calculator, confirm each check
1. Port each mechanic from PoB's `Modules/CalcDefence.lua` / `CalcOffence.lua` / `CalcPerform.lua` (MIT) into core: Guard pool in `defense/` (`effectivePool`, mitigation order Guard → ES → Ward → Life), Runic Ward regen/cost, block formula, Critical Weakness per-stack value, Inevitable crits, Decay, ailment constants (bleed/poison/ignite durations, bleed rate), leech rework, jewel radius 0.84, trap limit. Each gets a unit test citing the PoB file:line and, where the fixture exercises it, a check that core's number matches the pinned PoB value.
2. Hand references to removed/renamed gems in `recommend/*`, `gems/*`, `advice/*`, taken from PoB's 0.24–0.26 changelog and gem data (grep the removal/rename list); Brutality → Pure Brutality.
3. `engineAgreement`/reconciliation include `sharedGuardAbsorb`.
4. `ONE_ZERO_CONFIRMED`: add each id only when `test/capabilities.test.ts` shows core reproducing the 1.0 fixture's PoB values; repoint `e2e/one-zero-notice.spec.ts` to a genuinely newer line (e.g. `1_1`) so it still tests the gate.
5. Hand tables: `gear/audit.ts` `SOUL_CORE_*`, `gear/waystone.ts`, `ninja/url.ts` `BASE_SLUGS`, `gear/compare-target.ts`, `gear/bases.ts`, `pob/trade-stat-map.ts`, `trade2-stats.json`: update from PoB 0.26.0 data, or mark `asOfPatch: '0.5.5'` and degrade gracefully where PoB has no source.

### Batch 4: Patch-day switches and non-analysis content
- Workers Builds vars (production change, confirm with the user first): `NEXT_PUBLIC_LIVE_PATCH=1.0.0`, `NEXT_PUBLIC_LEAGUES` = 1.0 leagues, `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` off.
- Non-PoB data (`atlas-tree.json`, `monster-stats.json`, test-only `mods.json`/`skills.json`/`mod-bases.json`) and `apps/web/src/data/*` rows still `asOfPatch` 0.5.x stay flagged by `SourceFlag` until a PoB-derived or user-approved source exists. Out of scope for the analysis upgrade.

## Critical files
- Data/tooling: `packages/data/generated/*`, `apps/web/scripts/sync-data.mjs`, new `tools/pob2/`, `scripts/pob2/`, `packages/data/scripts/`, `vendor/pob2/PIN.json`
- Core: `src/tree/index.ts`, `src/capabilities.ts`, `src/health/class.ts`, `src/keystones/index.ts`, `src/defense/{constants,index}.ts`, `src/pob/{snapshot,to-model,items,export,engine}.ts`, `src/gear/{gem-levels,tiers,analyze,audit,waystone}.ts`
- Web: `src/lib/{usePobEngine,pobEngineBrowser,constants,patch}.ts`, `scripts/fetch-pob-calc.mjs`, `pob-calc.lock.json`
- Tests: `test/reference/*`, `test/golden/*`, `tree.test.ts`, `pob2-oracle*.test.ts`, `pob-engine.test.ts`, `capabilities.test.ts`; web `dataSanity`, `engineTreeGate`, `pobEngineBrowser`; e2e `pob-engine-browser.spec.ts`, `one-zero-notice.spec.ts`

## Verification
- Every batch: `npm run check`, `npm run test:coverage -w @poe2/core` (90/75 floors), `npm run build -w @poe2/web`, CI e2e green before merge.
- Batch 1: `pob2:verify` passes; `version.json` names `3d6df1a`; a `1_0` code's tree check reads `current`; golden diff reviewed and explained in the PR.
- Batch 2: `pob2:oracle --check` reproduces every PlayerStat of the 1.0 fixture; `pob-engine-browser.spec.ts` passes; disco-pob-calc parity CI green and release assets present.
- Batch 3: each capability confirmed by core matching the 1.0 fixture's PoB values; character page for that code shows no "not yet" for confirmed checks.

