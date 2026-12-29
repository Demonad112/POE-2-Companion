# Damage lines the fallback calculator drops silently

Status on 2026-12-29: measured and planned. The plan is #265; batch 1 (#266) is merged and batch 2 is #269. Batches 3 and 4 have no issue yet and need the owner's yes. Batches 1 and 2 changed core: the figures below are from before them.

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

Core: `main` after #263. PoB2: the pinned `e149e23`.

- 12,775 distinct lines. PoB reads 5,653 that core drops (2,150 once numbers are ignored). Most are defence.
- 215 of the 2,150 move the hit DPS of at least one tested skill; `results.md` lists them. 156 of these are in the game now by PoB's data (a passive, a rollable mod, a base or a current unique); the others are old text.
- Skills tested: Shield Wall, Leap Slam, Rapid Shot, Ethereal Knives, Fire Trap, Storm Wave, Detonate Dead, Entangle, and on copies of the crossbow code Lightning Arrow, Lightning Spear, Whirling Slash and Explosive Grenade. Leap Slam and Lightning Arrow were also run with charges, ailments, Rage, exposure and similar switched on. No totem or minion skill, because core estimates neither.
- Wrapped lines: none is dropped because of how `joinWrapped` works. Eight have a half that core reports already; 25 are dropped joined or not, and are counted above.

Effect of removing a line in PoB, build config unchanged:

| Build | Line | Effect |
|---|---|---|
| Smith of Kitava | 10% aftershock chance | Leap Slam -8.7%, Pounce -9.1% |
| Smith of Kitava | 5% aftershock chance | Leap Slam -4.4% |
| Smith of Kitava | Warcries Empower an additional Attack | Leap Slam -5.2%, Shield Wall -2.3%, Shield Charge -2.2% |
| Smith of Kitava | 10% and 25% Warcry Cooldown Recovery | Leap Slam -3.5% and -3.0%, Shield Wall -1.5% and -1.3% |
| Smith of Kitava | 21% Warcry Cooldown Recovery, on a weapon | none |
| Smith of Kitava | Rage gain (two lines) and three Affinities | none |
| Smith of Kitava | Accuracy Rating is Doubled | -12% to -14% |
| `pob2-1-0` | +20 Accuracy | about -6.7% |
| Fire Trap 22 | +19 and +29 Accuracy | up to -1.9%, attacks only |
| `pob2-own`, `ninja-default` | each candidate line | none |

The crossbow code has no dropped lines. Core makes no estimate for the two Lich codes or Detonate Dead (spells). So the Smith is the only reference build with a gap that core doesn't already cover, because accuracy comes from the code's saved stats.

## Findings to keep in mind

- **Rage is counted as typed.** Core uses the config's `multiplierRage` as it is (`input.ts`, `counters.rage`); PoB caps it at maximum Rage. Setting it to 100 on the Smith code raises core's Shield Wall from 209,775 to 323,362 (+54%), and PoB's figure doesn't change. The code saves the real number as the `Rage` stat, but not every code has it.
- **Core is well under PoB on the Smith's slams even so:** Leap Slam 5,803 against 9,776, Pounce 102 against 252. The dropped lines explain part of that, not all. The rest wasn't looked into.
- **No page shows the list.** Each estimate carries the lines core didn't read (`unread`), but the site never shows them, so batch 2 alone changes nothing a player sees.
- **Affinities.** `Grants Moderate Berserk Affinity` and similar lines carry damage, speed and skill levels. Each bonus needs a number of items with the affinity's tag. PoB counts tagged items from tags in the item text, and no reference code has any, so PoB gives 0 there too. The generated data has no Affinity line.
- PoB's `ModCache.lua` holds 1,485 more dropped patterns that aren't in the generated data. They weren't sorted into groups.
- `mod-tiers.json` keeps only the first line of a multi-line affix. `mods.json` isn't from PoB and includes monster, map and heist mods, so `results.md` no longer counts it.
- Core never counts a curse, `buffOnslaught` or a Blinded enemy from the code either, and doesn't say so. That is a gap on the gem and config side, not a dropped line, so it isn't in the batches.
- Mage's Legacy lines are handled in `input.ts`, not in `parseModLine`, so they aren't a gap.
- `docs/decisions.md` drops porting ailments, leech, block, radius and Decay to core. Core estimates attacks only.

## Recommendations

Passives and rollable mods are counted from PoB's data. Builds are the reference builds that have one of the lines and an estimate.

| Group | Passives / rollable | Builds | Do | Why, and likely effect |
|---|---|---|---|---|
| Aftershocks | 16 / 2 | Smith | **read** the general, Mace and "additional Aftershock" lines | PoB multiplies a slam's DPS by 1 + chance. Smith's Leap Slam +15%, Pounce +10% (the 5% passive isn't in its weapon set). "Empowered Slams" and "every second Slam is Ancestrally Boosted" need uptime: report |
| Rage | 48 / 24 | Smith | **fix the cap**, leave the lines out | the saved `Rage` stat already includes them. Report only "No Rage effect" and Rage effect per Buried Blade |
| Warcries, Empowered Attacks | 19 / 9 | Smith | **report** | core has no warcry uptime. Hides about 2% to 5% per line on the Smith |
| Affinities | none in the data | Smith | **report** | needs item tags the code doesn't have |
| Cooldown recovery | 28 / 40 | none | **read** the plain and Grenade lines | the pass has `cooldownRecovery`; only gem quality fills it. Matters for the 32 attacks with a cooldown, up to +50% on Explosive Grenade |
| Added damage from life, mana or life cost | 1 / 8 | none | **read** | the code saves Life, Mana and Life cost. 4% to 130% by line and build |
| Enemy resistance, Intimidated | 21 / 7 and 39 / 13 with the next row | none | **read** the ones without a condition ("Enemies in your Presence have -#% to Fire Resistance", "no Elemental Resistances", "Intimidated"), **report** the rest | +10% for Intimidated; 0.5% to 90% for resistance |
| Exposure effect, Crushed, Cursed or Electrocuted enemies take more | in the row above | none | **report** | depend on exposure, a curse or an ailment |
| Onslaught, Unholy Might | 1 / 1 | none | **report** | uptime. +8% to +20% for Onslaught |
| "While you have a Totem", per Minion | 9 / 0 | none | **report** | the filter drops any line naming a totem or minion, even when the player gets the bonus |
| Ring, amulet, quiver and small passive effect | 8 / 2 | none | **report** | scales other lines. +1% to +48% |
| Spell damage, minion damage or projectile speed also applies | 1 / 0 | none | **report** | needs the other increases, which core doesn't read |
| Grenades activate twice | 1 / 0 | none | **report** | one passive |
| Rare one-offs ("Iron Will", "You are Blind", Heavy Stunned enemies) | see `results.md` | none | **report** | one or two sources each |
| Accuracy, attributes, skill cost | 146 / 73 | five | **leave out** | already in the code's saved stats |
| Shock and ailment magnitude, Blind effect | in `results.md` | both monk codes, Smith | **leave out** | settled (ailments); removing the shock lines changed nothing |
| Curse magnitude, Arcane Surge | in `results.md` | spells only | **leave out** | core counts neither curses nor spells |

## The test

No CI change needed. `npm run data:build` gets one more exporter that writes the name of every PoB modifier core might care about, with an example line, to a new file in `packages/data/generated`. It covers the generated lines plus PoB's Affinity and `ModCache` lines, and isn't copied into the site. The `pob2-data` job already checks that `data:build` reproduces that folder.

A core unit test then runs each example through `parseModLine` and fails on a dropped line unless its modifier name is on a committed "not offence" list, or the line is on a short exceptions list with a reason. A name on neither list fails too, so a new kind of modifier can't slip in. There are 956 names today to sort once; 124 belong to lines that move DPS, and 116 dropped lines carry one of those names without moving anything.

## Batches

One PR each, in this order.

1. **Slams and Rage** (Smith): read the aftershock lines; use the saved `Rage` stat, and cap the config value when it is missing.
2. **Report what isn't read** (Smith): every "report" row returns `null`, so the estimate lists it. On the Smith this adds up to 7 lines to the 9 it lists now.
3. **Read the simple ones** (no reference build): cooldown recovery, damage from life, mana and life cost, enemy lines without a condition.
4. **The test**, last, so its exceptions list starts short.

## Not verified

- Totem and minion skills. Radius jewels are settled as out.
- The bow, spear and grenade figures come from a bare character, so their sizes are too large.
- The "read" changes of batch 3: nothing was built.

## Rerunning

The scripts in `scripts/` are one-off analysis, not maintained. They expect `/tmp/silent-offence/repo`, a `git archive` copy of the repo with `node_modules` linked, and the scripts themselves in `/tmp/silent-offence/w`; replace `REPO` with the checkout's path. The bundles are made with the repo's esbuild: `parse263.mjs`, `input.mjs`, `inputL.mjs`, `core.mjs` and `pass.mjs`, from `parse.ts`, `input.ts`, `src/index.ts` and `pass.ts`. `inputL.mjs` is `input.ts` with one added line that pushes each weapon set's lines to `globalThis.__L`; `ref.mjs` shows the shape.

PoB comes from the engine packs in `apps/web/public/pob-calc` (`unpack.mjs`), so nothing is fetched. All files match `PIN.json` except three missing ones that parsing doesn't use.

Order: `unpack.mjs`, `units.mjs <out>`, `xml.mjs`, `pob.lua`, `cmp.mjs`, `prep.py`, `ref.mjs`, then `sweep.lua` with `NAME` and `JOBS` set (and `SH`, `SI` to split one job; Storm Wave needs three parts), `rest.py`, `on.py`, `count.py`, `results.py`. `wrap.mjs`, `rage.mjs` and `aff.lua` are the single checks above. `rm.lua` needs `B`, `M` and `K`, and an `rm.json` of `{build: {groups: [[index, skill]], lines: [...]}}` made from `ref.json` and `H.json`.
