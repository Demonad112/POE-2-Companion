# Game data at the oracle's PoB2 commit (7d6f530, v0.23.1, tree 0_5)

The 0.5 oracle fixtures (`../ninja-default`, `../pob2-own`: `oracle.json`, `groups.oracle.json`) and the stats stored
in the 0.5 reference codes were computed by PoB2 at 7d6f530 (`../legacy-oracles.json`). A test that measures core's
mini-calc against those numbers must read the game data from the same commit, or it measures the 0.5→1.0 data
change instead of the engine. These are `packages/data/generated/{bases,pob-skills,skill-levels,passive-tree,version}.json`
as committed at 477d11e (before the 1.0 regeneration), gzipped. Never edit them by hand.

The engine moved to 0.26.0 in pob-1-0 Batch 2, but these oracles did not: they must reproduce their codes' 0.23.1
PlayerStats. Reading the 1.0 data here instead fails 12 of `offence-accuracy.test.ts`'s checks. Delete this folder
when that test measures a 1.0 code against 1.0 data (Batch 3).
