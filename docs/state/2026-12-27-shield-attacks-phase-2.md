# Core damage: shield attacks (item 16, phase 2)

- **Done:** Core damage phase 2 (item 16), branch `claude/shield-attacks-phase-2`: core uses the shield as the weapon of skills that hit with it (damage per level, physical per 15 shield armour, their own attack time and crit) and reads never dealing critical hits, attack damage per 75 shield armour, damage while holding a shield, against burning enemies and within a distance, levels for one named skill, a corrupted gem's level, Heft and Atalui's Bloodletting. Shield Wall went from -96% to -14% against PoB, Shield Charge from -76% to -11%.
- **Now:** where the browser engine doesn't run, the Damage tab estimates Shield Wall, Shield Charge, Resonating Shield and Shield Throw builds. Shield Wave and Magma Spray get no estimate, because another skill triggers them. Lines "against Frozen Enemies" count only when the config says the enemy is frozen, no longer when it is only chilled.
- **Open:**
  - Item 16, changed: three of the six 1.0 reference codes now meet the 25% bar.
  - Item 16, optional: phase 3, hit spells (Detonate Dead). Addy decides.
  - New, Later: Leap Slam's attack speed. Core reads 2.44 attacks a second, PoB 1.34. Its estimate looks close (8% high) only because other damage is missing.
  - New, Later: core applies every support in a group, also one that can't support the skill (Heavy Swing on Shield Throw slows it by 10%).
