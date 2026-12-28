# Core damage: dual wielding and swing time (item 22)

- **Done:** STATE item 22, two of four gaps (branch `claude/dazzling-shannon-oc7yz3-core-damage`). Two weapons of one type now each get a pass, hits with both weapons are counted, and the skill's own while-dual-wielding stats are read: every dagger skill on the two dual-wield codes is within 6% of PoB (before: -31 to +14). Gem levels that add to the attack time (30 skills, Leap Slam among them) are counted.
- **Now:** core's fallback figures change for dual-wield builds and for those 30 skills. `skill-levels.json` carries `additionalAttackTime` as a sixth level value and a `doubleHits` flag; PoB pin unchanged.
  Leap Slam on the Shield Wall code moved from 8 to -44 against PoB: the speed overestimate was hiding missing damage (Infernal Cry's fire, Rage as fire damage, Mageblood). Its shown estimate is now further from PoB than before.
  Two weapons of different types still read the main hand only: the data doesn't say which skills can use both.
- **Open:** item 22 stays until Addy decides on the other two gaps. Recommended: drop both.
  Crossbow ammunition multiplier: no reference code has a crossbow.
  Supports that can't support the skill: on the eight reference codes only two Mark supports on Pounce mismatch, and they change no figure. `require` and `exclude` are already in `pob-skills.json` if a code ever shows it.
  Noticed, not fixed: attack speed reads about 5% low on every skill of the Shield Wall code.
