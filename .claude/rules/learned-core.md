---
paths:
  - "packages/**"
---

# Lessons: core, data and the PoB engine

- (2026-12-29, #263) Test a new mod reader on the line as the generated data stores it, not only on the typed sentence: PoB splits some over two lines. Check: packages/core/test/offence-crossbow.test.ts
- (2026-12-28, #210) Compare each factor with PoB (hit, speed, multiplier), not only the DPS: a speed that read too high hid missing damage on Leap Slam. On trial.
