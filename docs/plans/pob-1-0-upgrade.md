# PoE2 1.0 / PoB2 0.26.0 Upgrade Plan & State

Consolidated from `docs/plans/pob-1-0-upgrade.md` and `docs/plans/pob-1-0-upgrade-handoff.md`. Last verified on `main` @ `c6fe52c` (2026-12-18).

## Current State

| Piece | Current Value | Target |
|---|---|---|
| Generated data (`packages/data/generated/version.json`) | **Done** (#50): PoB2 `0.26.0` (`3d6df1a`), game `1.0.0`, tree `1_0` | Done |
| Engine source (`packages/pob-calc`) | **Done** (in-repo `@poe2/pob-calc`, moved from `disco-pob-calc`) | Done |
| Engine release & lock (`apps/web/pob-calc.lock.json`) | **Done** (#73 / Phase C1): `pob-calc-v0.26.0-1` (`3d6df1a`), `engineMatchesData === true` | Done |
| Extractor (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`) | **Done** (#50): PoB2-only stat ids (`mod_stats.lua`), no RePoE | Done |
| 1.0 reference builds | **Committed** (#81): 5 poe2db codes in `packages/core/test/pob2/poe2db-1-0/` | Wire into oracles & `offence-accuracy.test.ts` |
| Oracle-era 0.5 data (`packages/core/test/reference/oracle-data-7d6f530/`) | **Kept** (0.5 `offence-accuracy` fails 12/30 checks on 1.0 data) | Delete once `offence-accuracy.test.ts` uses a 1.0 code |
| `ONE_ZERO_CONFIRMED` (`packages/core/src/capabilities.ts`) | **Empty** (same-line 1.0 checks run; gates only a newer line) | Populate per verified check |
| PoB fork `Demonad112/PathOfBuilding-PoE2` | `dev` = upstream `v0.26.0` | No change needed |

## Completed Batches
- [x] **Batch 0:** plan & decisions (core TS stays the calculator; PoB2 MIT is the sole source — no RePoE2, no GPL `poe2brain`).
- [x] **Batch 1 (#50):** extractor in-repo, 0.26.0 data regenerated, stat ids reversed from PoB2 `tradeHashes`, engine gated on `pinCommit === pobCommit`.
- [x] **Batch 2 (#73 / Phase C1):** engine moved into `packages/pob-calc`, `pob-calc-v0.26.0-1` released & locked, full-engine e2e running again.

## Remaining Batches

> **2026-12-18:** re-audited at `54c1ea1`. Remaining work, status per item and order now live in [`finish-1-0.md`](finish-1-0.md); the lists below are background. Several Batch 3 items are obsolete (core reads them from PoB) or done; see that file's §1.

### Batch 3 — Port PoB 0.26 mechanics into `@poe2/core` & confirm checks
1. **Core mechanics** (cite PoB `Modules/CalcDefence.lua` / `CalcOffence.lua` / `CalcPerform.lua` file:line + unit tests):
   - Guard pool in `defense/` (`effectivePool`, mitigation order Guard → ES → Ward → Life).
   - Runic Ward regen/cost.
   - Block formula: `round((base+BASE)*(1+INC)*MORE)`, spell block starts from `BlockChance`.
   - Critical Weakness (+1% flat per stack, max 10), Inevitable crits reroll loop (−50% per reroll), Decay debuff.
   - Ailment constants (bleed 900→1800 %/min, bleed duration 5→8 / player 5, poison 2→4 s, ignite 4→5 s, impale max 20).
   - Leech rework (amount/duration, base duration 1 s), jewel radius multiplier `1.2 → 0.84`, `TrapBaseLimit = 5`.
2. **Gems, stats & legacy handling:**
   - Removed/renamed gems in `recommend/*`, `gems/*`, `advice/*` (e.g. Brutality III → Pure Brutality, Mirage Archer → Projected Mirage, Overcharge → Overamplification, Darkness → Nightguard; Fire/Cold/Lightning Penetration → Elemental Penetration).
   - Map unmapped Brutality I/II 1.0 stats: `non_skill_base_all_damage_%_to_gain_as_physical`, `support_steel_infusion_elemental_damage_+%_final`.
   - Add "legacy roll" matching for 0.5 rolls outside 1.0 ranges (currently text-only and skipped from item score/dead-stat/upgrade advice).
   - Wire `gemLevelRequirements` in `apps/web/src/app/character/page.tsx`.
   - Include `sharedGuardAbsorb` in `engineAgreement`/reconciliation.
   - Duelist and Shadow constellation art.
3. **Oracles & tests:**
   - Wire the 1.0 poe2db codes (`packages/core/test/pob2/poe2db-1-0/`, PR #81) into `pob2:oracle` / `offence-accuracy.test.ts`; then delete `packages/core/test/reference/oracle-data-7d6f530/` and drop `KNOWN_DATA_GAPS` in `tree.test.ts`.
   - Populate `ONE_ZERO_CONFIRMED` per check matching PoB values; repoint `e2e/one-zero-notice.spec.ts` to a newer line (e.g. `1_1`) so it keeps testing the gate.
4. **Hand tables:** update from PoB 0.26.0 (or mark `asOfPatch: '0.5.5'` and degrade gracefully): `gear/audit.ts` `SOUL_CORE_*`, `gear/waystone.ts`, `ninja/url.ts` `BASE_SLUGS`, `gear/compare-target.ts`, `gear/bases.ts`, `pob/trade-stat-map.ts`, `trade2-stats.json`.

### Batch 4 — Patch-day switches & non-PoB content (owner confirm first)
- Workers Builds vars: `NEXT_PUBLIC_LIVE_PATCH=1.0.0`, `NEXT_PUBLIC_LEAGUES` (1.0 leagues), `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` off.
- Non-PoB data (`atlas-tree.json`, `monster-stats.json`, test-only `mods.json`/`skills.json`/`mod-bases.json`) and `apps/web/src/data/*` rows still at `0.5.x` stay flagged by `SourceFlag` until a PoB-derived or owner-approved source exists.

## PoB 0.23.1 → 0.26.0 Reference Delta (Key Facts)
- **Tree `1_0`:** 5,422 nodes, 1,322 notables, 38 keystones (−Dance with Death; +Arcane Archery, Embrace the Night, Emergency Aid, Indomitable Will, Trarthan Ingenuity, Withering Disintegration), 66 jewel sockets; Duelist (Master at Arms, Knight), Shadow (Assassin, Infiltrator). `classStarts` labels: 50986 Duelist, 44683 Shadow, 54447 Witch. Abyssal Lich shares the Lich wheel (27 ascendancies, 26 wheels).
- **Gems:** 966 → 1,243.
- **Unchanged constants:** resist cap 90 hard / 75 default, armour ratio 10, evade/deflect caps 95, ES delay 4 s.

## Gotchas
- `packages/pob-calc/vendor/pob2` is a symlink to `../../../vendor/pob2`; Emscripten NODEFS must mount `realpathSync(...)`.
- `pob2:verify` rejects extra files in `vendor/pob2`; upstream PoB specs live in `packages/pob-calc/build/pob2-full/` (`scripts/checkout-pob2.sh --specs`).
- Five upstream specs fail on unmodified PoB2 `3d6df1a` (Fox Idol bonding, 2× Darkness Enthroned augments, Corrupting Blood, Flame Breath); listed in `lua/spec_runner.lua` `upstreamFailures` tied to `UPSTREAM_FAILURES_PIN`.
- `0.26` bases are keyed by metadata id and names repeat — never key by bare base name.
- Mod stat ids leave 68 mods with `stats: []` (incl. 21 flat life-regen mods whose per-second text floors — owner decided to keep them unresolved).
- PoB's StatDescriber prints signed decimal ranges with `%d`; `mod_stats.lua` permits a same-shape render only for that truncation.
- `gear-score-reference.test.ts` goldens update with `UPDATE_GOLDEN=1`, not `-u`.
- `pob2:sync` takes 8–15 min through the proxy; set `POB2_SYNC_TMP` to scratch and run in background.
- Related review: `docs/plans/pob-redux-review.md` (optional `patches/pob2/*.patch` queue + larger 1.0 golden corpus).

## Verification (every batch)
`npm run check`, `npm run test:coverage -w @poe2/core` (90/75 floors), `npm run build -w @poe2/web`, and green CI e2e before merge.
