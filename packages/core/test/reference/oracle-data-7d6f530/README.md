# Game data at the oracle's PoB2 commit (7d6f530, v0.23.1, tree 0_5)

The oracle fixtures (`../*/oracle.json`, `../*/groups.oracle.json`) and the stats stored in the 0.5 reference codes
were computed by PoB2 at `pinCommit` in `apps/web/pob-calc.lock.json` (7d6f530). A test that measures core's
mini-calc against those numbers must read the game data from the same commit, or it measures the 0.5→1.0 data
change instead of the engine. These are `packages/data/generated/{bases,pob-skills,skill-levels,passive-tree,version}.json`
as committed at 477d11e (before the 1.0 regeneration), gzipped. Never edit them by hand.

Delete this folder when the oracles move to the 1.0 engine (pob-1-0 Batch 2); the tests that read it
(`offence-accuracy.test.ts`) then go back to `packages/data/generated`.
