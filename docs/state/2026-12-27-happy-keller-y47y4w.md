# Core damage: attack basics and traps (item 16, phase 1)

- **Done:** Core damage phase 1 (item 16), branch `claude/happy-keller-y47y4w`: core reads a trap's own hit instead of the throw, uses the code's accuracy for hit chance, reads each group's own weapon set, applies Frost Bomb's exposure and keeps damage-over-time supports off hits. Fire Trap went from -96% to -4% against PoB, Shrapnel Trap from no estimate to -9%.
- **Now:** where the browser engine doesn't run, the Damage tab estimates trap builds. Poison Trap no longer gets an estimate, because its hit deals no damage.
- **Open:**
  - Item 16, changed: two of the six 1.0 reference codes now meet the 25% bar. The Fire Trap reference build has no trap damage modifiers, so they were never the gap (core read the throw instead of the hit), and Dark Consequences comes from the support Doedre's Undoing, not Despair.
  - Item 16, next: phase 2, shield attacks (Shield Wall, -96%). Needs the shield as an off-hand weapon (base damage per level, 1.0 s attack time), added physical per 15 shield armour, "Never deal Critical Hits", attack damage per 75 shield armour, Heft and Atalui's Bloodletting. Estimated to land at -9% to -14%. The app only shows estimates when PoB's figure is within 25% of core's, so aim for -20% or better.
  - Item 16, optional: phase 3, hit spells (Detonate Dead). A rough estimate puts it near -20%, and it depends on buffs from other groups. Decide after phase 2.
  - New, Later: crossbow skills have the same data problem traps had (the gem's first effect is the ammunition, the shot is the second), so core reads the wrong multiplier. No 1.0 reference code covers one.
  - New, Later: two weapons. PoB averages both hands; core reads the main hand only.
- **Settled:** Essence Drain and Dark Consequences stay without a core estimate: Essence Drain's TotalDPS is 0 in PoB, Dark Consequences needs about seven mechanics for one support, and the browser engine covers both (Addy approved the plan, 2026-12-27).
