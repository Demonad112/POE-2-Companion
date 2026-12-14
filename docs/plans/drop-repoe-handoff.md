# Handoff: mod stat ids from pinned PoB2, drop RePoE

Status: **done 2026-12-14 on `claude/pob-1-0-1`** except the CI portion of step 5 (#51 `pob2-data` job still sets `REPOE_MODS` and excludes `mod-tiers.json`/`bases.json`). See `pob-1-0-batch1-handoff.md`.

## Goal

`packages/data/scripts/build-mod-tiers-pob.mjs` gets each mod's stat ids and ranges (`stats: [[statId, min, max]]`) from RePoE-fork at an unpinned URL (`https://repoe-fork.github.io/poe2/mods.min.json`). If that is missing, it carries them over from the previous artifact. Because of that:

- `mod-tiers.json` cannot be reproduced from `vendor/pob2/PIN.json`.
- The #51 `pob2-data` CI job has to skip `mod-tiers.json` and `bases.json` (`REPOE_MODS: ''`).

The goal is to work out the stat ids and ranges from the pinned PoB2 files alone. Then remove RePoE and the carry-over from this builder.

When this is done:

- `npm run data:build` reads nothing but `vendor/pob2`.
- `mod-tiers.json` is reproducible, and CI compares it on every run.
- `unresolvedStatIds` stays a list of real gaps; no ids are guessed.
- The stat ids match today's RePoE-backed artifact, apart from reviewed exceptions recorded below.

## Why it works: PoB2 already stores the ids, as hashes

PoB2's exporter `src/Export/Scripts/mods.lua` writes `tradeHashes = { [hash] = { lines } }` into every mod in `src/Data/Mod*.lua`. It builds each hash like this:

```lua
-- Modules/Common.lua
GGG_STAT_HASH32_SEED = 0xC58F1A7B ; GGG_TRADE_SEED = 0x02312233
HashStats(stats, extraStat) = murmurHash2(concat(intToBytes(murmurHash2(id, STAT_SEED)) for id in stats [+ extraStat]), TRADE_SEED)
```

Here `stats` is the **full `stats` list of one stat-description entry**, from `src/Data/StatDescriptions/stat_descriptions.lua`. That file ships in the pin. So you can hash every description entry's stat list, reverse the map, and turn each mod's hashes back into stat ids.

Reference: `docs/modSyntax.md` and `docs/addingMods.md` in PoB2 cover runtime mod parsing (`ModParser`). Read them for background; this work does not change PoB.

## Prototype results (PoB2 0.26.0 @ 3d6df1a, against the shipped `mod-tiers.json`)

- Across PoB2's `ModItem`, `ModCorrupted`, `ModJewel`, `ModFlask`, `ModCharm` and `ModItemExclusive`, 10093 of 10306 hashes resolve.
- Against our 3070 mods:

| Result | Count | Cause | Fix |
|---|---|---|---|
| Same stat ids as RePoE | 2856 | | |
| PoB2 gives extra ids | 24 | The hash covers every stat in the description entry. That includes stats displayed together with the mod's own, which are not on the mod: `local_weapon_no_physical_damage` (local phys % mods), `quality_display_*_is_gem` (AdditionalAmmo), `cannot_cause_bleeding` | Keep only the entry's stats that the mod actually carries (see step 2) |
| Fewer ids than RePoE | 1 seen (`ElementalDamageTakenWhileStationaryEssence1`) | RePoE also lists a **hidden** stat with no description (`essence_buff_elemental_damage_taken_+%`). `mods.lua` skips those, so no hash covers it | Decide whether core needs hidden stats (step 4) |
| Hash not resolved | 190, all `JewelRadius*` | Radius jewel mods are hashed with an extra stat: `local_jewel_mod_stats_added_to_notable_passives` for `nodeType == 2`, `..._small_passives` for `nodeType == 1` | Hash each entry a second time with each extra stat |

The prototype was a throwaway LuaJIT script. Rebuild it in the repo following steps 1–2; don't go looking for it. The core of it:

```lua
local desc = dofile("Data/StatDescriptions/stat_descriptions.lua")
local byHash = {}
for _, e in ipairs(desc) do if e.stats then byHash[HashStats(e.stats)] = e.stats end end
for id, m in pairs(dofile("Data/ModItem.lua")) do for h in pairs(m.tradeHashes) do ids = byHash[h] end end
```

## Plan

1. **Exporter** (`tools/pob2/export/mods.lua`):
   - Also emit `tradeHashes` (hash → text lines) and `nodeType` for every mod.
   - Add a new export, for example `stat-descriptions` (add it to `scripts/pob2/run.mjs --export`). It loads the pinned `stat_descriptions.lua` and emits each hash's stat ids. For each hash, emit `HashStats(stats)` plus the two radius-jewel variants, together with the entry's variants (`limit`, `text` and the value handlers `k`).
   - Use PoB's own `HashStats` and `murmurHash2` from headless; don't port the hash to JS.
   - One hash can, in theory, come from more than one entry. Fail the export if that happens, rather than choosing one.

2. **Stat ids and ranges** (the hard part):
   - For each `tradeHashes` line, pick the description variant whose `text` matches the mod line.
   - Read each `{n}` value or `(min-max)` range from the text.
   - Undo the variant's value handler (`negate`, `per_minute_to_per_second`, `divide_by_one_hundred`, `milliseconds_to_seconds*`, `divide_by_ten_1dp_if_required`, `double`, …) to get stored units.
   - A stat whose `limit` and placeholder say it is absent from this variant is not on the mod. This removes the 24 extra ids.
   - A variant whose `limit` fixes a value, such as `"1|#"` or `0`, fixes that stat to that value.
   - **Check each result by rendering it forward with PoB's own `Modules/StatDescriber.lua`.** Pass the stats at their min and at their max, and the output must equal PoB's text for the mod.
   - If no variant matches, or the render disagrees, the mod gets `stats: []` and is listed in `unresolvedStatIds`, as today. Never guess.
   - Decide where to do the work. In Lua, inside the exporter, StatDescriber is right there; this is recommended. In the JS builder, you would need the variants exported.

3. **Builder** (`packages/data/scripts/build-mod-tiers-pob.mjs`):
   - Delete `--repoe`, `loadRepoe`, `REPOE_DEFAULT`, the previous-artifact carry-over for `stats`, and `rangesAgree` / `DISPLAY_SCALES` / `TEXT_CANNOT_SHOW_RANGE`. They are replaced by the forward render check, and any hand-listed exception has to move there.
   - `generatedFrom` names only the PoB2 commit.
   - Keep `displayOnly` and the `baseTags` / `baseClass` carry-over for non-gear bases as they are. They are not RePoE.
   - Update the header comment.

4. **Review the diff against today's artifact.** RePoE 1.0.0.2.8 already has 0 unresolved, so for the switch, compare against the current `mod-tiers.json`. While RePoE is still reachable, a one-off script can compare against it too; don't commit that script. List every mod whose stats change in the PR body. For hidden stats like the essence case:
   - grep `packages/core` for uses of the dropped stat ids. Core joins character payload stat ids on `mods[].stats`.
   - If core needs a hidden stat, take it from PoB2's mod data if it exists there. If it doesn't, keep it in a small hand-reviewed override file with a comment saying why. Don't bring back the URL.

5. **CI and docs:**
   - In #51's `pob2-data` job, remove `REPOE_MODS` and the `mod-tiers.json` / `bases.json` path exclusions. The job then compares all of `packages/data/generated`.
   - Update AGENTS.md ("Mod stat ids come from RePoE-fork …"), `docs/plans/pob-1-0-batch1-handoff.md` and `docs/plans/pob-1-0-upgrade.md` §3.
   - `apps/web/public/monster-stats.json` also comes from RePoE, but it is non-PoB data built outside this repo. Leave it out of scope.

6. **Tests:**
   - Add a Lua spec in `tools/pob2/spec/export_spec.lua`. It should check that HashStats on `{"base_maximum_life"}` matches `IncreasedLife1`'s tradeHash `3299347043`, that a radius-jewel mod resolves, and that a local phys % mod gets exactly `local_physical_damage_+%`.
   - Add a `node --test` case for the builder's output shape.
   - Regenerate the data. Then run `npm run check` and the core goldens (`npx vitest run -u` in `packages/core`, reviewing the diff). Any stat-id change shows up there.

## Done when

- Rebuilding at a clean pin twice gives byte-identical `mod-tiers.json`, with no network.
- `unresolvedStatIds` is no longer than today's (0), or each new entry is explained in the PR body.
- `pob2-data` compares all generated files and is green.
- No `repoe` reference remains in `packages/data/scripts`, `scripts/pob2` or `.github/workflows`.
