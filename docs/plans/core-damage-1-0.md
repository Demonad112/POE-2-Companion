# Core damage for traps, shields and spells (STATE item 16)

Goal: the main skill of each 1.0 reference code within 25% of PoB's figure in core's fallback calculator. The browser PoB engine already covers these skills.

Rules: mechanics come only from the pinned PoB2 in `vendor/pob2`. Don't loosen the bar, tune numbers to fit a code, or widen a baseline without explaining it in the PR. Core ports a mechanic only when a core calculation uses it. One phase, one branch, one PR; Addy approves each merge.

| # | Phase | Before | Result or estimate | Status |
|---|---|---|---|---|
| 1 | Attack basics and traps | Fire Trap -96%, Shrapnel Trap none | -4%, -9% (measured) | This PR |
| 2 | Shield attacks: Shield Wall | -96% | -9% to -14% (estimate) | Next |
| 3 | Hit spells: Detonate Dead | none | about -20% (rough estimate, may miss) | Optional, decide after phase 2 |
| 4 | Damage over time and granted skills | none | - | Not planned; the browser engine covers them |

The app shows an estimate only when `|codeDps / estimate - 1| <= 0.25`, so an estimate below PoB's must be within 20% of it.

## Phase 2

Failing tests first: the Shield Wall main-skill row in `packages/core/test/offence-accuracy.test.ts`, and zero crit chance with Resolute Technique.

1. **Export** (`tools/pob2/export/skill-levels.lua`, `packages/data/scripts/build-skill-levels.mjs`): per-level off-hand minimum and maximum, physical per 15 shield armour, `attackTime`, `critChance`.
2. **`offence/input.ts`**: build a shield weapon from the item's `Armour:` line, only for skills with the `shieldAttack` flag. Read the shield, crit and skill-level lines, and Atalui's Bloodletting.
3. **`offence/pass.ts`**: a "never crit" flag and a maximum-physical modifier.
4. Leave out Infernal Cry's uptime unless the test misses without it.

Other skills with the flag: Magma Spray, Resonating Shield, Shield Charge, Shield Throw, Shield Wave.

### Facts measured in headless PoB

- Shield Wall is level 32 on the reference code: 20, +9 melee, +2 "all Shield Wall Skills", +1 corrupted.
- Base damage at level 32 is 210 to 315, plus 5 to 7 physical per 15 shield armour. The shield has 1943 armour, so `floor(1943 / 15) = 129`. Times the base multiplier 5.1 this gives PoB's 4391 to 6293 exactly.
- Attack time is 1.0 s and the level's crit chance is 5%.
- Atalui's Bloodletting: 2% of damage gained as physical per 20 life cost, 40% at most. PoB gives 30% here.
- Prototype, adding one at a time: shield source -62%, shield lines -45%, burning -42%, enemy within 2 m -38%, Atalui's -25%, Infernal Cry -18%. Heft (30% more maximum physical) and Mageblood's speed (39%, core reads 30%) are added by arithmetic only.

### Where PoB does it (paths under `src/` at the pin)

| Mechanic | Source |
|---|---|
| Off-hand base damage, physical per 15 armour | `Data/SkillStatMap.lua:2440`, `:2498` |
| Shield as the attack's source | `Modules/CalcOffence.lua:2812-2828`, `:4428-4433` |
| Shield armour | `Modules/CalcDefence.lua:865` |
| Attack damage per 75 shield armour | `Modules/ModParser.lua:1690` |
| Never deal Critical Hits | `Modules/ModParser.lua:2493` |
| Heft, Atalui's Bloodletting | `Data/Skills/sup_str.lua:4572`, `:556` |

## Phase 3, if approved

Needs the spell base table, crit and cast time, corpse life (32,956 x 12.5%), spell levels, spell crit lines, Arcane Surge and Sigil of Power. 64 damaging spells have no estimate today, but the result depends on buffs from other groups, and one missed buff puts it outside the bar.
