# Upgrading Path of Building

How to move the site to a new PoB2 release, and the rules for accepting test results that change. A live runbook, last used for 0.28.1. The 1.0 upgrade it was written for (Batches 0–4) is finished; its PRs are in [decisions.md](../decisions.md), under Labels.

The data, the browser calculator and the test oracles move together. An enabled web build fails unless `pob-calc.lock.json`, the calculator manifest and generated `version.json` name the same PoB2 commit. On the upgrade branch, use `sha256: null` while the artifact builds, then pin the matching release before merge.

## Steps

Pin a PoB2 release commit, not the head of `dev`: its tag, or, when upstream didn't tag it, the "Release X.Y.Z" commit on upstream's `master`.

1. **Data and oracles:** `npm run pob2:sync -- --commit <sha>`, `npm run data:build`, `npm run pob2:oracle`. Sync takes 8–15 minutes: run it in the background, with `POB2_SYNC_TMP` set to a scratch folder. Needs LuaJIT (`scripts/pob2/install-luajit.sh`) or Docker.
2. **Calculator source:** follow "Bump PoB2" in [`packages/pob-calc/README.md`](../../packages/pob-calc/README.md) (fixtures, specs, native patches, corpus).
3. **Codes' own stat rows:** the 1.0 reference codes and the calculator's four real exports carry PoB's cached `PlayerStat` rows. Re-write only those rows from `snapshot().export` (`scripts/pob2/run.mjs`), never the build itself. `test/pob2/poe2db-1-0/` and the 0.5 codes stay as they came: they prove older codes still load.
4. **Review every changed test result** with the rules below.
5. **Release, pin, then merge:** create the `pob-calc-vX.Y.Z-N` release on the PR branch, pin it in the same PR, and after the merge check the live site with [Cloudflare runbook §1](cloudflare.md#1-bump--pin-the-browser-pob-engine).
6. **Verify every PR:** `npm run check`, `npm run test:coverage -w @poe2/core` (floors 90/75), `npm run build -w @poe2/web`, and green CI e2e before merge.

## Accepting changed test results

**Always:** run `npx vitest run -u` (or `UPDATE_GOLDEN=1` for `gear-score-reference`), read the diff, and quote the changed keys in the PR body. **A golden change the PR doesn't explain is a regression until shown otherwise.** `engineAgreement` on the reference codes must not fall.

| Files | Intended | Regression |
|---|---|---|
| `pob-skills.json`, `golden/*.expected.json` | Damage of skills using the changed supports moves **toward** PoB's `groups.oracle.json` | Defence goldens move; damage moves for skills without those supports; any skill moves away from the oracle |
| `reference/*/oracle.json`, `groups.oracle.json`, `offence-accuracy` | New baselines, with each build's error stated | A deleted fixture still read elsewhere; a loosened tolerance |
| Defence and score goldens | Only fixtures that have the changed mechanic | The pool changes on other builds |
| `monster-stats.json`, damage-axis tests | Values match PoB's `Data/Misc.lua` exactly | Map levels change; levels go missing |
| `soul-cores.json`, gear audit | Only items with Soul Cores | Other gear results move |
| A PR that touches no data or engine | Nothing | Any golden or e2e expectation change |

- Keep the 25% main-skill bar in `offence-accuracy.test.ts`. A build that misses it is recorded in the test as a known gap with its PoB reason and listed in the PR, never by loosening the bar.
- Never lower the coverage floors, or delete a test, to get green.
- Never edit `packages/data/generated` or an oracle file by hand. Change the exporter or builder and run it.
- Cite PoB's file and line for every mechanic. What PoB doesn't settle goes in the PR as unconfirmed, not guessed.
- A change PoB's own notes don't mention is accepted only as shipped behaviour, and named in the PR and in `docs/decisions.md`.

## Gotchas

- `packages/pob-calc/vendor/pob2` is a symlink to `../../../vendor/pob2`; Emscripten NODEFS must mount `realpathSync(...)`.
- `pob2:verify` rejects extra files in `vendor/pob2`. PoB's own specs live in `packages/pob-calc/build/pob2-full/` (`scripts/checkout-pob2.sh --specs`).
- `upstreamFailures` in `packages/pob-calc/lua/spec_runner.lua` is tied to `UPSTREAM_FAILURES_PIN`: re-check it on LuaJIT at every new pin. At 0.28.1 it is empty.
- Item bases are keyed by metadata id and names repeat. Never key by base name.
- PoB prints signed decimal ranges with `%d`; `mod_stats.lua` allows a same-shape render only for that truncation.
- Life-regen mods with per-second text floors stay in `unresolvedStatIds` (owner's decision).
- 0.27.0 moved quest rewards from Config to the tree. Codes saved earlier carry them as Config inputs (`packages/data/sources/quest-rewards-legacy.json`).
- 0.28.0 renamed item types: `Shield` became Tower Shield, Crest Shield, Targe and Buckler, and quarterstaves became `Quarterstaff` (caster staves keep `Staff`). `baseClass` in `mod-tiers.json` and PoB's essence keys still use the game's classes (`Shield`, `Warstaff`). `packages/core/test/item-types-0-28.test.ts` checks every reader.
- To trace a moved number, run the build on the new PoB source with one old file swapped in, or compare each modifier `Tabulate` returns under both pins.
- `ONE_ZERO_CONFIRMED` (`packages/core/src/capabilities.ts`) is empty and only gates a newer tree line. Fill it at the next one.
- `monster-map-levels.json` and the Atlas tree are not PoB data. Re-source them when the Atlas or Waystones change.
