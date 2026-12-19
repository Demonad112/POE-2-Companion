# Finish 1.0: Remaining Work Plan

Written 2026-12-18 against `main` @ `54c1ea1` (PR #84 merged, CI green). Supersedes the open-work lists in [`pob-1-0-upgrade.md`](pob-1-0-upgrade.md) (Batches 3–4) and [`web-audit-2026-12.md`](web-audit-2026-12.md) (F9–F13, optional items). Those files still hold the background, PoB delta and dropped audit claims. This file is the order of work.

Rules for every PR: PoB2 at the pinned commit (`vendor/pob2/PIN.json`, `3d6df1a`) is the only source for game mechanics. Never edit `packages/data/generated` by hand (change an exporter or builder and run `npm run data:build`). Never lower the coverage floors (90/75). Each PR updates `STATE.md` before merge.

## 1. Status (verified against code, 2026-12-18)

Status key: **Done**, **Partly**, **Open**, **Obsolete** (no longer applies), **Dropped** (owner decision 2026-12-18).

### PR #84 claims
| Item | Status | Evidence |
|---|---|---|
| F9 "Try an example character" | Done | `apps/web/src/components/ImportBar.tsx:14,429-447,552`; `apps/web/public/examples/smith-of-kitava-shield-wall-99.code.txt` (byte copy of `packages/core/test/pob2/poe2db-1-0/`); `apps/web/e2e/example-character.spec.ts`, green on main |
| B5 single patch pill | Done | `apps/web/src/components/shared/SourceFlag.tsx` (`compact`); `apps/web/src/components/builds/BuildPicker.tsx:57`; `apps/web/test/patchLine.test.ts` |
| `gemLevelRequirements` wired | Done (attack gems only) | `apps/web/src/app/character/page.tsx:31,136,143`; `apps/web/src/lib/useGemLevelRequirements.ts`; `packages/core/src/gear/gem-levels.ts:22` reads `levels[i][4]` = `levelRequirement` (`packages/data/scripts/build-skill-levels.mjs:55`). `skill-levels.json` holds 125 attack skills, so spells fall back to the level comparison (documented in `gem-levels.ts:6-8`) |

### PoB 1.0 Batch 3
| Item | Status | Evidence |
|---|---|---|
| Guard pool (`effectivePool`) | Done (PR 6) | `packages/core/src/keystones/index.ts:364-400` sums Ward, life, ES, mana; no Guard. PoB: `Modules/CalcDefence.lua:517-580`; `sharedGuardAbsorb` is a PlayerStat (`Modules/BuildDisplayStats.lua:195`) |
| `sharedGuardAbsorb` in `engineAgreement` | Done (PR 6) | `packages/core/src/pob/engine.ts:95-108` already compares every PlayerStat in the code, so Guard is checked once it is exported. What's missing is reading it into `defense` (PR 6) |
| Runic Ward | Done | `keystones/index.ts:381-384`, `defense/index.ts:64-67` |
| Block formula, ailment constants (bleed/poison/ignite/impale), leech rework, jewel radius 0.84, `TrapBaseLimit` | Obsolete for core | Core reads these values from PoB output and calculates none of them (`defense/index.ts:196` reads `blockChance`; no ailment DoT, leech, radius or trap calc in `packages/core/src`). The browser PoB engine supplies them |
| Critical Weakness | Done | `packages/core/src/offence/input.ts:89-97`, `offence/pass.ts:209-210` |
| Inevitable crits | Done (PR 6) | Absent from core. PoB: `Modules/CalcOffence.lua:4072-4090`, `data.inevitableCritDamageBonusPerReroll = -50` (`Data/Misc.lua:521`) |
| Decay | Obsolete for core | PoB DoT debuff (`Modules/CalcOffence.lua:6345`). Core takes DoT DPS from PoB (`pob/engine.ts`, `dotDps`) |
| Brutality I/II 1.0 stats | Done (PR 4) | `packages/data/generated/pob-skills.json` lists `non_skill_base_all_damage_%_to_gain_as_physical` and `support_steel_infusion_elemental_damage_+%_final` under `unmapped`. PoB maps them in its global `Data/SkillStatMap.lua:985,1271`, which `tools/pob2/export/skills.lua:4-5` deliberately skips. Same gap: Elemental Penetration (`base_penetrate_elemental_resistances_%`, `SkillStatMap.lua:1107`), Overamplification (`shock_effect_+%`). 427 of 628 supports have unmapped stats |
| Renamed/removed gems | Done | No `Mirage Archer`, `Overcharge`, `Brutality III`, `Fire/Cold/Lightning Penetration` left in `packages/core/src` or `apps/web/src`; Darkness→Nightguard import migration at `packages/core/src/pob/export.ts:228` |
| Hand table `gear/bases.ts` | Done | Renamed-base map `packages/core/src/gear/bases.ts:41,56` |
| Hand tables `gear/waystone.ts`, `gear/compare-target.ts` | Obsolete | Hold no patch-specific values |
| Hand table `pob/trade-stat-map.ts` | Obsolete | Type-only design stub (`trade-stat-map.ts:1-6`); nothing reads it |
| Hand table `ninja/url.ts` `BASE_SLUGS` | Obsolete while `NINJA_IMPORT_BLOCKED` | League slugs; unabbreviated new leagues need no entry (`url.ts:25-28`) |
| Hand table `SOUL_CORE_LIMITS` | Done (PR 3, #92; row below is the pre-PR state) | `packages/core/src/gear/audit.ts:262-282` comes from the 0.5.5 patch notes; PoB carries `limit` per rune in `Data/ModRunes.lua` |
| `trade2-stats.json` | Done (G2, #100; snapshot 02611c9; row below is the pre-G state) | `packages/data/trade2-stats.json` `patch: 0.5.5`, fetched 2026-11-02 from the GGG trade API; no fetch script in the repo |
| Legacy-roll matching | Dropped | Text-only lines stay as they are (`packages/core/src/gear/text-mods.ts:249-270`) |
| Duelist & Shadow constellation art | Dropped | Both use the generic figure (`apps/web/src/lib/constellationShapes.ts:6,117-118`) |
| Replace `oracle-data-7d6f530`, re-point `offence-accuracy.test.ts` | Done (PR 5) | `packages/core/test/offence-accuracy.test.ts:7,18-27` uses 0.5 codes through `test/helpers/oracle-data.ts`. 1.0 inputs: 5 codes in `test/pob2/poe2db-1-0/`, plus `test/reference/pob2-1-0/` (with oracles) |
| `ONE_ZERO_CONFIRMED` | Obsolete | `packages/core/src/capabilities.ts:4-7,50`: the data is 1.0, so a 1.0 code is on the same line and every check runs. The set now only gates a newer tree line; fill it on the next line bump |
| `KNOWN_DATA_GAPS` | Done | Removed in #53 (`8c54a20`) |
| Re-point `one-zero-notice` e2e | Obsolete | The spec was removed with `OneZeroNotice` in #74 |

### PoB 1.0 Batch 4
| Item | Status | Evidence |
|---|---|---|
| `NEXT_PUBLIC_LIVE_PATCH` / `NEXT_PUBLIC_LEAGUES` / `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` | Done in code; owner checks the dashboard | `apps/web/src/lib/constants.ts:12,18,25`: LIVE_PATCH defaults to the data's `1.0.0`, LEAGUES defaults to Conquerors of Wraeclast + Standard, the outdated flag defaults off. Only stale overrides in Workers Builds (prod and Previews) could undo this |
| `atlas-tree.json` | Done (G1, #101; snapshot 02611c9; row below is the pre-G state) | `treeName: Atlas-0.5.5` from poe2db `atlas-skill-tree/4.5`; no builder in the repo |
| `monster-stats.json` | Done (PR 7; map levels stay a sourced input) | Built from RePoE (`generatedFrom`); no builder in the repo. PoB has the monster tables (`Data/Misc.lua:6-15`); map levels (WorldAreas) do not come from PoB |
| `apps/web/src/data/*` at 0.5.x | Partly: `starterBuilds.ts` (#95), `startClasses.ts` and ranked `strategies.ts` rows (F13 apply) are 1.0; other 0.5.x helpers remain | `sourceMeta.ts` (6 sources at 0.5.x), `startClasses.ts:25` |

### Web audit
| Item | Status | Evidence |
|---|---|---|
| F11 share-link OG previews | Done (#89); character name added 2026-12-18 at the owner's request | `apps/web/worker/shares.ts`, `packages/core/src/share/preview.ts` |
| F13 1.0 re-rank (starter builds, Duelist/Shadow, Farm tiers) | Partly: `/builds` done in #95 (owner's 5 1.0 codes, rough rank from poe.ninja, ConquestCapped, KeenGamer, ARPG Meta, 2026-12-18). Rest done 2026-12-19: G3 proposal (#102) applied to `startClasses.ts` and `strategies.ts` | `apps/web/src/lib/patch.ts:99`, `apps/web/src/data/startClasses.ts` |
| D2 Cinzel preload | Dropped | `apps/web/src/app/layout.tsx:71` `preload: false` is deliberate; LCP is unmeasured |
| PX8 11px → 12px | Dropped | `apps/web/src/app/tokens.css:91,121` |
| Phase E ideas | Dropped | Unspecced |

### Hygiene
| Item | Status | Evidence |
|---|---|---|
| `pob2-data` job: no `REPOE_MODS`, no excluded files | Done | `.github/workflows/ci.yml:86-135`; last full run green 2026-12-18 |
| pob-redux ideas (patch queue, golden corpus) | Dropped | [`pob-redux-review.md`](pob-redux-review.md) |
| PR #82 (dependency group) | Closed; replaced by PR 1 (#88) | See below |
| PoB2 fork `dev` is 11 commits past the pin | Watch | `dev` @ `1871953`. Fixes: Fox Idol and Flame Breath (`ea2dafd`), Corrupted Blood (`306c7fc`), Enfeeble (`e342f24`), Soul Eater (`d08a7d8`), baseFlags inference (`01b8050`). These cover 3 of the 5 `upstreamFailures`. No release tag yet; re-pin on `0.26.1` with [runbook §1](../runbooks/cloudflare.md) |

### PR #82 verdict
- `check` fails because typescript-eslint does not support TypeScript 7.
- `e2e/finishing.spec.ts:53` (404 page) fails with `pageerror: Transition was skipped. New ViewTransition started`. It failed on **both** `desktop` and `mobile`, in **both** CI runs, while `main` passes, so it is not a flake: an update causes it. Most likely cause (confirm in PR 1): Next 16.5.1 starts its own view transition during `router.push`. That races `useRouteTransitions` in `apps/web/src/components/layout/NavBar.tsx:31-70`, whose `document.startViewTransition(...)` promises are never handled, so the skipped one surfaces as a page error.
- Keep: vitest + @vitest/coverage-v8 5.1.2, playwright + @playwright/test 1.66.0, @axe-core/playwright 4.14.1, @cloudflare/workers-types, @types/react 19.3.4, next + eslint-config-next 16.5.1 (with the NavBar fix).
- Drop: typescript 7.0.2 (stay on 5.9.x until typescript-eslint supports 7), @types/node 26 (stay on 22.x to match the Node 22 runtime).
- Close #82 once PR 1 merges (`.github/dependabot.yml` is already deleted, so it will not be recreated).

## 2. Remaining PRs, in order

Sessions: **S1** (Sonnet, PRs 1–3, independent), **S2** (Opus, PRs 4–7, stacked), **G** (Gemini, after S2 merges), then a short Sonnet review of G's PRs. S1 and S2 can run at the same time, but S2's PRs 4, 5 and 7 need LuaJIT (`scripts/pob2/install-luajit.sh`) or Docker.

### PR 1: Dependency updates replacing #82 (S1, Sonnet, parallel)
- **Goal:** take the safe updates from #82 and fix the view-transition race so the 404 test passes.
- **Files:** `package.json`, `apps/web/package.json`, `packages/*/package.json` as needed, `package-lock.json`, `apps/web/src/components/layout/NavBar.tsx`.
- **Approach:** bump the "Keep" list above. Look up Next 16.5's view-transition behaviour (Context7). If Next now wraps navigations itself, delete `useRouteTransitions`. Otherwise keep it and attach `.catch(() => {})` to the returned transition's `ready`, `finished` and `updateCallbackDone`, and skip starting a new transition while one is active.
- **Tests:** `npm run check`, `npm run build -w @poe2/web`, `npm run js-budget -w @poe2/web` (do not `--update` unless a page grows >5% and you say why), full e2e in CI. `e2e/finishing.spec.ts:53` must pass on both projects.
- **Risk:** low. Watch the a11y and nav specs for transition timing.
- **Done:** CI green; #82 closed with a comment linking the PR.
- **Goldens:** none.

### PR 2: F11 share-link previews (S1, Sonnet, parallel)
- **Goal:** Discord and Reddit cards for `/character/<id>` that show class, ascendancy, level and main skill, but never the character name.
- **Files:** a core helper (e.g. `packages/core/src/share/preview.ts`, exported, unit-tested) that derives the preview from the analysis; the share POST client in `apps/web/src`; `apps/web/worker/*` (store `preview` with the share, validate and length-cap it; on `/character/<id>` serve `character/index.html` through `HTMLRewriter` setting `og:title`, `og:description` and `twitter:*`); worker tests.
- **Rules:** no analysis logic in web (AGENTS.md). Shares without `preview` get the generic card. If a new binding or var is added, duplicate it under `previews` ([runbook §3](../runbooks/cloudflare.md)). Prefer storing it in the existing share body over a D1 migration; if a migration is needed, note the manual preview-D1 step.
- **Tests:** unit tests for the helper and for Worker rewriting (escaping, missing preview, unknown id); `npx wrangler deploy --dry-run --config apps/web/wrangler.jsonc`.
- **Risk:** medium (Worker on prod). HTML-escape every field.
- **Done:** CI green; dry run clean; a preview URL shows the tags (`curl` the HTML).
- **Goldens:** none.

### PR 3: Soul Core limits from PoB (S1, Sonnet, parallel)
- **Goal:** replace the hand `SOUL_CORE_LIMITS` (`gear/audit.ts:262-282`) with PoB's per-rune `limit` (`Data/ModRunes.lua`).
- **Files:** a `tools/pob2/export/` exporter (or extend an existing one), a builder in `packages/data/scripts/`, a generated JSON through `npm run data:build`, `gear/audit.ts`, its tests. Review the "changed in 0.5.5" effects table next to it: keep it only if a test or the UI still needs it, otherwise delete it.
- **Tests:** audit unit tests; `npm run test:scripts`; the `pob2-data` CI job must reproduce the output.
- **Risk:** low. Needs LuaJIT; if this session can't build it, move the PR to S2.
- **Done:** no hand limit table left; CI (including pob2-data) green.
- **Goldens:** a new generated file; gear-audit outputs change only for items with a Soul Core.

### PR 4: Export PoB's global stat map for gems (S2, Opus)
- **Goal:** support (and active) stats that PoB maps through `Data/SkillStatMap.lua` should reach core, which fixes Brutality I/II, Elemental Penetration, Overamplification and the rest of the 427 supports with unmapped stats.
- **Files:** `tools/pob2/export/skills.lua` (for each stat a gem uses that has no own `statMap` entry, emit PoB's global mapping, without triggering the lazy global lookup), `packages/data/scripts/build-pob-skills.mjs`, `packages/data/generated/pob-skills.json` (via `data:build` only), `packages/core/src/offence/input.ts:274-296` (consume the newly mapped mod names: `ElementalDamage` MORE already has a `SUPPORT_DAMAGE` key, `DamageGainAsPhysical` BASE is already read; add `ElementalPenetration` only if the offence pass applies penetration, otherwise leave it reported as unread).
- **Tests:** a unit test per newly read support (Brutality I/II on a physical skill against PoB's numbers); `offence-accuracy` should not get worse.
- **Risk:** medium. A large regeneration of `pob-skills.json`; misapplied mods inflate DPS.
- **Done:** Brutality I/II are no longer in `unmapped`; CI including pob2-data green.
- **Goldens:** `pob-skills.json`; `packages/core/test/golden/*.expected.json` only where a reference build uses an affected support.

### PR 5: 1.0 oracles replace 0.5 (S2, Opus; after PR 4)
- **Goal:** accuracy tests run on 1.0 data and 1.0 codes.
- **Files:** for each code in `packages/core/test/pob2/poe2db-1-0/`, run `npm run pob2:oracle` to create `oracle.json` and `groups.oracle.json` under `packages/core/test/reference/poe2db-1-0/<name>/` (the code stays where it is, or is copied with its README provenance); re-point `offence-accuracy.test.ts` at `packages/data/generated`; delete `packages/core/test/reference/oracle-data-7d6f530/` and `test/helpers/oracle-data.ts`; remove `legacy-oracles.json` entries and 0.5 fixtures only if no other test reads them (`grep` first).
- **Tests:** keep the 25% main-skill acceptance bar. Record each build's error in the test as the new baseline. Coverage must stay at or above the floors.
- **Risk:** medium. Some 1.0 builds (Lich, Detonate Dead, traps) may exceed 25%. Do not loosen the bar silently: mark those builds as known gaps with their PoB reason, and list them in the PR.
- **Done:** no 0.5 oracle data left in the repo; CI green.
- **Goldens:** new oracles; `offence-accuracy` expectations.

### PR 6: Guard pool and Inevitable crits in core (S2, Opus; after PR 5)
- **Goal:** the two remaining 1.0 mechanics core calculates itself.
- **Files:** `packages/core/src/defense/index.ts` (`guard` from PlayerStat `sharedGuardAbsorb`, with typed `<Type>GuardAbsorb` where present), `keystones/index.ts` `effectivePool` (order Guard → ES → Ward → Life, citing `CalcDefence.lua:517-580`; check the order there rather than trusting this line), `model/breakdowns.ts`/`attribution.ts` labels, `offence/pass.ts` (Inevitable crit reroll loop and the −50%-per-reroll bonus, `CalcOffence.lua:4072-4090`).
- **Tests:** unit tests with PoB-computed values from a code that has Guard (find one, or patch the reference code); golden update.
- **Risk:** medium. A pool total change ripples into score and progress.
- **Done:** a build with Guard shows it in the pool; engine agreement stays the same or improves.
- **Goldens:** `main-reference-defence.expected.json`, `gear-score-*.expected.json` (`UPDATE_GOLDEN=1`) change **only** if the fixture has Guard or Inevitable.

### PR 7: Monster tables from PoB (S2, Opus or Sonnet; after PR 4)
- **Goal:** `monster-stats.json` no longer depends on RePoE for anything PoB has.
- **Files:** `tools/pob2/export/monster-stats.lua` (`data.monsterLifeTable`, `monsterDamageTable`, `monsterArmourTable`, `monsterEvasionTable`, `monsterAccuracyTable`, ailment and poise thresholds from `Data/Misc.lua:6-15`), a builder in `packages/data/scripts/`, `version.json` `artifacts` (so `pob2-data` reproduces it). The map-level part (`mapLevels`, `mapsByLevel`, `tiers`, from WorldAreas) has no PoB source: keep it as a committed, sourced input file read by the builder, and flag it.
- **Tests:** `score/damage-axis` and Headroom tests; `npm run test:scripts`.
- **Risk:** low to medium. Values may differ from RePoE; the diff must be explained.
- **Done:** CI including pob2-data green; RePoE no longer named in `generatedFrom` for the tables.
- **Goldens:** `monster-stats.json`, damage-axis expectations.

### Batch G: Gemini (large-context research; after S2 merges)
Three draft PRs, prompt in §5: G1 the 1.0 atlas tree builder, G2 `trade2-stats.json` refetch, G3 the rest of F13 (Duelist/Shadow starters and Farm tiers; `/builds` was done in #95). Then a short Sonnet session reviews and fixes them.

### Owner-only step
Workers Builds → `poe2-companion` → Variables, for **Production and Previews**: delete any `NEXT_PUBLIC_LIVE_PATCH` set to `0.5.x`, any `NEXT_PUBLIC_LEAGUES` naming a 0.5 league, and any `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED`. Then retry the build. Keep `NEXT_PUBLIC_NINJA_PROXY_BASE` as is.

## 3. Golden and oracle changes: intended vs regression

| PR | Files expected to change | Intended | Regression |
|---|---|---|---|
| 1 | none (maybe `js-budget.json` if Next grows) | — | any golden or e2e change |
| 2 | none | — | any golden change |
| 3 | new generated soul-core file, audit expectations | only items with Soul Cores | other gear outputs move |
| 4 | `pob-skills.json`, `golden/*.expected.json` for builds with affected supports | DPS of skills using Brutality I/II, Elemental Penetration, etc. moves **toward** PoB's `groups.oracle.json` | defence goldens move; DPS moves for skills without those supports; any skill moves away from the oracle |
| 5 | new `reference/poe2db-1-0/*`, `offence-accuracy` expectations | new baseline numbers, with each build's error stated | a deleted fixture still read elsewhere; a loosened tolerance |
| 6 | defence/score goldens | only fixtures with Guard or Inevitable change | pool changes on builds without Guard |
| 7 | `monster-stats.json`, damage-axis tests | table values match PoB `Data/Misc.lua` exactly | map levels change; missing levels |

Always: `npx vitest run -u` (or `UPDATE_GOLDEN=1` for `gear-score-reference`), read the diff, and quote the changed keys in the PR body. A golden change the PR doesn't explain is a regression until shown otherwise. `engineAgreement` on the reference codes must not fall.

## 4. Dropped, and why
- **D2 Cinzel preload:** `preload: false` is deliberate and LCP is unmeasured (no Lighthouse CI).
- **PX8 11 → 12px:** visual change with no defect behind it.
- **Phase E ideas** (progress export/QR, snapshot diff, boss matrix, compact toggle, `share_target`): unspecced features, not part of finishing 1.0.
- **Patch queue and golden corpus** ([pob-redux-review](pob-redux-review.md)): the 5 poe2db codes become the 1.0 oracle set (PR 5). Re-pin on the next PoB2 release rather than carry patches.
- **Duelist/Shadow constellation art:** the generic figure works; original art is design work for later.
- **Legacy-roll matching:** 0.5 rolls fade out with the league; text-only display stays accurate.
- **Obsolete Batch 3 rows** (block, ailments, leech, radius, trap limit, Decay, `ONE_ZERO_CONFIRMED`, one-zero e2e, `KNOWN_DATA_GAPS`, waystone, compare-target, trade-stat-map, `BASE_SLUGS`): see §1 for why each no longer applies.

## 5. Prompts

### S1: paste into a new Sonnet session (first PRs)
> Read `AGENTS.md`, `apps/web/AGENTS.md`, `STATE.md` and `docs/plans/finish-1-0.md` (§1 and §2, PRs 1–3). Do PRs 1, 2 and 3 in that order, each on its own branch from `main` and each as its own draft PR (if the finish-1-0 docs PR isn't merged yet, base on its branch instead). Follow each PR's Files, Tests and Done exactly. PR 1: replace Dependabot PR #82 with the "Keep" updates only (TypeScript stays 5.9.x, @types/node stays 22.x), and fix the view-transition race in `apps/web/src/components/layout/NavBar.tsx` so `e2e/finishing.spec.ts:53` passes on both projects (check Next 16.5's own view-transition behaviour with Context7 first). Close #82 after PR 1 merges. PR 2: F11 previews with class, ascendancy, level and main skill only, never the character name; preview logic lives in `@poe2/core`, the Worker only rewrites tags; run the wrangler dry run. PR 3: Soul Core limits from PoB `Data/ModRunes.lua` through an exporter and `npm run data:build` (install LuaJIT with `scripts/pob2/install-luajit.sh`; if that fails, stop PR 3 and say so). Rules: never edit `packages/data/generated` by hand, never lower coverage floors, no guessed game numbers. Run `npm run check` before each push, watch each PR's CI and fix failures. Add one line to `STATE.md` per merged PR. Report what merged, what's open and any blockers.

### S2: paste into a new Opus session (after S1 starts; can overlap)
> Read `AGENTS.md`, `STATE.md` and `docs/plans/finish-1-0.md` (§1–§3, PRs 4–7). Install LuaJIT (`scripts/pob2/install-luajit.sh`) and run `npm run pob2:sync -- --pinned` in the background first (8–15 min; set `POB2_SYNC_TMP` to scratch). Do PRs 4 → 5 → 6, then 7, each a stacked draft PR. Cite the PoB file:line for every mechanic; anything PoB doesn't settle goes in the PR as unconfirmed, not guessed. Follow §3 for every golden or oracle change and quote the changed keys in each PR body. Run `npm run check` and `npm run test:coverage -w @poe2/core` before each push. When PR 7 is up, tell the owner Batch G can start once S2 merges.

### G: paste into Gemini (owner starts it after S2 merges)
> You are working on the GitHub repo `Demonad112/POE-2-Companion` (Node 22, npm workspaces; read `AGENTS.md`, `STATE.md`, `docs/plans/finish-1-0.md` first). Do three tasks, each on its own branch `gemini/<task>` from `main`, each as a **draft** pull request against `main`. Never merge, never force-push, never touch other branches.
>
> Hard rules (from AGENTS.md):
> 1. Never edit anything in `packages/data/generated/` by hand. Generated files are written only by a script you add or change in `packages/data/scripts/`, and the script's output is committed.
> 2. No analysis logic in `apps/web`; game-mechanics numbers come only from Path of Building PoE2. This batch is content and non-PoB data only.
> 3. Every external fact needs a source: URL, fetch date (UTC) and the patch it describes. Hand-written rows in `apps/web/src/data/*.ts` carry a `SourceRef` with `asOfPatch` (see `apps/web/src/data/sourceMeta.ts` for the shape). Do not invent numbers or rankings; if a source is missing, leave the row flagged and list it in the PR body.
> 4. Do not lower test coverage floors or delete tests to get green. Run `npm ci`, `npm run check` and `npm run build -w @poe2/web` before pushing; paste the summary lines into the PR body.
> 5. Keep `STATE.md` current: one line per PR under Open Work.
>
> **G1: 1.0 atlas tree.** `packages/data/generated/atlas-tree.json` is `treeName: "Atlas-0.5.5"` from `https://poe2db.tw/data/atlas-skill-tree/4.5/data_us.json`. Find poe2db's 1.0 atlas tree data URL. Write `packages/data/scripts/build-atlas-tree.mjs` that downloads it and writes `atlas-tree.json` in the **existing schema** (read the current file and every consumer first: `grep -rn "atlas-tree" apps/web/src packages/core/src`). Set `treeName` to the 1.0 name and `generatedFrom` to the URL. Add an npm script `build:atlas-tree` in `packages/data/package.json`. Then update hand content that names atlas node ids or names (`apps/web/src/data/atlasTree.ts`, `trapNodes.ts`, `strategies.ts`, `roadmap*.ts`, `endgameUpdate.ts`): fix removed or renamed nodes, and set those rows' `asOfPatch` to `1.0` only where you checked them against the new tree. Tests: `npx vitest run` in `apps/web`, and the e2e atlas specs (`npx playwright test e2e/dash-atlas.spec.ts --project desktop --trace off` after a build).
>
> **G2: trade stats refetch.** `packages/data/trade2-stats.json` is `{patch: "0.5.5", fetchedAt, source: "https://www.pathofexile.com/api/trade2/data/stats", entries}`. Add `packages/data/scripts/fetch-trade2-stats.mjs` (a descriptive User-Agent with no personal data, one request) that rewrites it in the same shape with `patch: "1.0.0"`. Run it, commit the result, then run `node apps/web/scripts/sync-data.mjs` and the core and web tests. List added and removed stat ids (counts plus 10 examples) in the PR body.
>
> **G3: rest of F13 1.0 re-rank.** `/builds` (`apps/web/src/data/starterBuilds.ts`) is done in #95: it lists the owner's five 1.0 codes; do not touch it. Files: `apps/web/src/data/startClasses.ts` (Duelist and Shadow starter rows; the eight early-access classes are asOfPatch 0.5), the Farm tier data behind `apps/web/src/lib/patch.ts:99` (`farmCardDesc`; trace where `tierPatch` comes from), and `apps/web/src/data/sourceMeta.ts`. First write `docs/plans/f13-proposal.md`: for each class starter or farm strategy, its proposed 1.0 rank, a one-line reason, and 1–3 sources (poe.ninja 1.0 league usage, official 1.0 patch notes, well-known creator tier lists), each with URL and fetch date. A rough rank is fine (owner, 2026-12-18). Commit the proposal **first** as its own commit and stop in the PR body with "Awaiting owner approval of the proposal". Only after the owner comments approval, apply it to the data files with `SourceRef asOfPatch: "1.0"` and new `sourceMeta` entries, and update the related unit and e2e expectations (`grep -rn "startClasses\|farm" apps/web/test apps/web/e2e`).
>
> When done, reply with: the three PR links, test results, every row you could not source, and anything you changed outside the files named here (there should be nothing).
