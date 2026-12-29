# Damage lines the fallback calculator drops silently

Status on 2026-12-29: measured, plan not finished, nothing approved. No site, core or data code has changed. The recommendations and batches below are drafts.

## What the owner asked for

A plan only, no code changes: find every modifier Path of Building (PoB) counts towards damage, crit, speed or reload where core's `parseModLine` returns `[]` (dropped) instead of a modifier or `null` (reported as not read).

1. Read `AGENTS.md`, `packages/core/AGENTS.md`, `packages/data/AGENTS.md` and `docs/decisions.md`, and leave out what is settled or dropped there.
2. Run every passive line (class versions too) and item mod line in `packages/data/generated` through core, wrapped lines joined as `input.ts` does, and through the pinned PoB2 parser. `vendor/pob2` is never edited.
3. List the lines PoB reads as offence and core drops, grouped by mechanic, with the number of passives and mods and the reference builds affected.
4. Recommend one per group: read it, report it as "not read", or leave it out, with the reason and likely effect on damage.
5. Propose a test that fails when a new PoB2 version adds a silently dropped line.
6. Split the work into batches of one PR each, most affected builds first.

The findings come before any question. The plan and batch issues are created only after the owner approves.

## Measured

Core: the head of #263 (`86bc28a`), which is merged. PoB2: the pinned `e149e23`.

- 12,775 distinct lines. PoB reads 5,653 that core drops (2,150 once numbers are ignored). Most are defence.
- 174 of the 2,150 move the hit DPS of at least one tested skill. `results.md` lists them. Its figures have conditions forced on, so they are upper bounds.
- Skills tested: Shield Wall, Leap Slam, Rapid Shot, Ethereal Knives, Fire Trap, Storm Wave, Detonate Dead, Entangle. No bow, spear, totem or minion skill was tested.

Effect of removing a line in PoB, build config unchanged:

| Build | Line | Effect |
|---|---|---|
| Smith of Kitava | 10% aftershock chance | Leap Slam -8.7%, Pounce -9.1% |
| Smith of Kitava | 5% aftershock chance | Leap Slam -4.4% |
| Smith of Kitava | Warcries Empower an additional Attack | Leap Slam -5.2%, Shield Wall -2.3%, Shield Charge -2.2% |
| Smith of Kitava | 10% and 25% Warcry Cooldown Recovery | Leap Slam -3.5% and -3.0%, Shield Wall -1.5% and -1.3% |
| Smith of Kitava | 21% Warcry Cooldown Recovery, on a weapon | none |
| Smith of Kitava | Accuracy Rating is Doubled | -12% to -14% |
| `pob2-1-0` | +20 Accuracy | about -6.7% |
| Fire Trap 22 | +19 and +29 Accuracy | up to -1.9%, attacks only |

The crossbow code has no dropped lines. Core makes no estimate for the two Lich codes or Detonate Dead (spells). On `pob2-own`, removing each of its 12 candidate lines changed no skill's hit DPS (Whirling Assault, Staggering Palm and Storm Wave have one). `ninja-default`, the same character with another config, was not run.

## Findings to keep in mind

- **Affinities.** `Grants Moderate Berserk Affinity` and similar lines carry damage, speed and skill levels in PoB. Core drops them, three reference builds have them, and `packages/data/generated` has none, so a test on that data alone misses them. Removing the Smith's three changed nothing. PoB needs a number of equipped items with the affinity's tag, which may be why; not checked.
- PoB's `ModCache.lua` holds 1,485 more dropped patterns that aren't in the generated data. They were swept too; the only output kept is what is said here.
- `mod-tiers.json` keeps only the first line of a multi-line affix. `mods.json` isn't from PoB and includes monster, map and heist mods, so the mod counts in `results.md` are too high.
- Accuracy and attribute lines move DPS, but core takes accuracy from the code's own `MainHandAccuracy`. Skill cost lines are similar: core reads `LifeCost`.
- Mage's Legacy lines are handled in `input.ts`, not in `parseModLine`, so they aren't a gap.
- `pass.ts` already uses `cooldownRecovery`, but only gem quality fills it. The plain "increased Cooldown Recovery Rate" line is dropped.
- `docs/decisions.md` drops porting ailments, leech, block, radius and Decay to core. Core estimates attacks only, so spell, minion and totem damage is out too.

## Draft recommendations

| Group | Draft | Why |
|---|---|---|
| Aftershocks, Ancestral Boost | read | largest real gap on a reference build |
| Warcries (empowered attacks, cooldown) | report, then decide on reading | core has no warcry uptime model |
| Cooldown recovery | read the general line | the pass supports it already |
| Affinities | report | need item tags |
| Enemy takes more damage, resistance, exposure | read the simple ones, report the rest | many depend on a condition |
| Onslaught, Unholy Might | report | depend on uptime |
| Added damage from life, mana or charges | report | need stats core may not have |
| "While you have a Totem" and similar | report | the filter drops any line naming a totem or minion, even when the player gets the bonus |
| Ring, amulet and small passive effect | report | scales other lines |
| Accuracy, attributes, skill cost | leave out | already in the code's stats |
| Ailments, spells, minions, totems | leave out | settled, or not estimated |

Draft test: a script in CI's `pob2-data` job runs the generated lines plus PoB's affinity and `ModCache` lines through both parsers. It fails on any line whose PoB modifier name is on an offence list, that core drops, and that isn't in a committed list with a reason. Changing CI needs the owner's yes.

## Next

1. Run `rm.lua` on `ninja-default` if its config could matter.
2. Review by hand the names the sweep couldn't settle (`rest.py`): maximum Rage, projectile count, Spell Damage applying to Attacks, Double Damage, Shock magnitude, Grenade lines, radius jewels, bow and spear lines. Sort the "other" group in `results.md`.
3. Check wrapped lines whose joined form core returns `null` for: `joinWrapped` doesn't join those, so they may be dropped instead of reported.
4. Recount mods without monster, map and heist entries, and give each group its reference builds.
5. Settle the recommendations, test and batches, show the owner, then ask. No issues before that.

## Rerunning

The scripts in `scripts/` are one-off analysis, not maintained. They expect `/tmp/silent-offence/repo`, a `git archive` copy of the repo with `node_modules` linked; replace `REPO` with the checkout's path. The bundles are made with the repo's esbuild: `parse263.mjs`, `input.mjs`, `inputL.mjs`, `core.mjs` and `pass.mjs`, from `parse.ts`, `input.ts`, `src/index.ts` and `pass.ts`. `inputL.mjs` is `input.ts` with one added line that pushes each weapon set's lines to `globalThis.__L`; `ref.mjs` shows the shape.

PoB comes from the engine packs in `apps/web/public/pob-calc` (`unpack.mjs`), so nothing is fetched. All files match `PIN.json` except three missing ones that parsing doesn't use.

Order: `unpack.mjs`, `units.mjs <out>`, `pob.lua`, `cmp.mjs`, then a `pats.json` of `[pattern, line]` pairs for the dropped lines, `sweep.lua` with `NAME` and `JOBS` set (four at once, about 100 s), `show.py` and `rest.py`. For the builds: `xml.mjs`, `ref.mjs`, `pob.lua` on `units-ref.json`, then `rm.lua` with `B`, `M` and `K` set. `rm.json`, `H.json` and `pats.json` came from inline snippets that weren't kept.
