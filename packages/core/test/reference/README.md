# Reference codes

`<name>/code.txt` is a PoB2 export code. **The code is the source of truth**: every number decoded from it is correct.

| File | What | Written by |
|---|---|---|
| `code.txt` | The pasted code. `ninja-default`: the owner's poe.ninja code; its `<Config>` is poe.ninja's default config. `pob2-own`: the same character exported from PoB2 with the owner's own config (5 power charges, chill and shock 27%, Rage 20, Combo 18). | the owner |
| `app.expected.json` | The owner's PoB2 0.23.1 app screenshots of the same code, transcribed. `otherSkills` holds a non-main group the owner selected in the Calcs tab, checked against `groups.oracle.json`. | hand |
| `oracle.json` | What headless PoB2 computes for the code: at `vendor/pob2/PIN.json`'s commit, or for the 0.5 codes at the commit in `legacy-oracles.json`: `stats`, `fullDpsSkills`, `export` (PlayerStat/MinionStat/FullDPSSkill as PoB would write them). | headless PoB2 run (committed fixture) |
| `groups.oracle.json` | One row per (`<Skill>` group, active skill) with PoB's main output when that group is selected. | headless PoB2 run (committed fixture) |

The oracle is a CI guard only (`-- --check`): it must reproduce every PlayerStat the code carries, and the groups oracle's main group must equal the code's TotalDPS (`../pob2-oracle.test.ts`, `../pob2-groups-oracle.test.ts`). If it does not, the engine pin or the runner is wrong, never the code. Nothing here is shown on the site.

The oracle files are never edited by hand.

## 1.0 poe2db codes

`poe2db-<name>/code.txt` are the five owner-supplied 1.0 codes in `../pob2/poe2db-1-0/` (provenance, classes and poe2db links in that folder's README) with their stat rows re-written from PoB at the pin; everything else in them is unchanged. Their `oracle.json` and `groups.oracle.json` come from headless PoB2 at `vendor/pob2/PIN.json` (`npm run pob2:oracle`), and `../offence-accuracy.test.ts` measures core against them on the 1.0 data in `packages/data/generated`. The 0.5 codes (`ninja-default`, `pob2-own`) stay for the many tests that read them; their oracles keep the commit in `legacy-oracles.json`.

## Crossbow code

`pob2-crossbow/` is built in headless PoB2 at the pin, not taken from a player: a level 80 character with one rare Siege Crossbow and eight crossbow skills, for the reload maths (`../offence-crossbow.test.ts`).
