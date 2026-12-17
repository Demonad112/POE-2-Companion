# Handoff: PoE2 1.0 / PoB2 0.26.0 upgrade

Plan: `docs/plans/pob-1-0-upgrade.md`. State as of 2026-12-17. Update this file at the end of every batch.

## State

| Piece | Value | Target |
|---|---|---|
| Generated data (`packages/data/generated/version.json`) | **done**: PoB2 0.26.0 `3d6df1a`, game 1.0.0, tree `1_0` (PR #50) | PoB2 0.26.0 `3d6df1a`, game 1.0.0, tree `1_0` |
| Engine lock (`apps/web/pob-calc.lock.json`) | **done**: `pob-calc-v0.26.0-1` / `3d6df1a`, repo `Demonad112/POE-2-Companion` (web audit Phase C1) | `pob-calc-v0.26.0-1` / `3d6df1a`, repo `Demonad112/POE-2-Companion` |
| Engine source | **moved into this repo**: `packages/pob-calc` (`@poe2/pob-calc`), copied from disco-pob-calc `6c48496` (PR #33 head). Branch `claude/focused-planck-lh6z8z`, draft PR open, not merged | merged; disco-pob-calc retired |
| Engine release | **done**: `pob-calc-v0.26.0-1` published. Tag scheme `pob-calc-vX.Y.Z-N` on `main` → `.github/workflows/pob-calc-release.yml` | `pob-calc-v0.26.0-1` published |
| Extractor | **done**: in this repo (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`), PIN `3d6df1a` | ported to this repo (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`) |
| Oracle-era data for accuracy tests | `packages/core/test/reference/oracle-data-7d6f530/` (0.5 data, gzipped): **kept** (see Batch 2) | deleted once `offence-accuracy.test.ts` measures a 1.0 code (Batch 3) |
| Live line on the site | 1.0 (`LIVE_PATCH` defaults to the data's 1.0.0): 0.5 meta builds demoted | unchanged; Batch 4 sets `NEXT_PUBLIC_LEAGUES` |
| 1.0 reference code | owner's shared 1.0 Shadow build with PoB2 0.26.0 oracles; the browser-engine e2e runs it now that the lock matches | run against the published browser engine |
| `ONE_ZERO_CONFIRMED` | empty: with 1.0 data a 1.0 code is same-line, so the set gates only a newer line (`capabilities.test.ts`) | confirmed checks only |
| PoB fork `Demonad112/PathOfBuilding-PoE2` | `dev` = upstream v0.26.0 | no change needed |

## Batches

- [x] Batch 0: plan and handoff. The TypeScript core stays the calculator, PoB2 is the only PoB data source, and the repo stays MIT.
- [x] Batch 1: extractor in-repo, regenerate PoB-derived data at 0.26.0, pin core class tables against generated data, derive mod stat ids from PoB2, gate the browser engine on `pinCommit === pobCommit` (PR #50).
- [x] Batch 2 (part 1: engine moved into `packages/pob-calc`; part 2: lock re-pinned in web audit Phase C1): engine bump and `v0.26.0-1` tag (Claude may push the tag), a public 1.0 fixture as the PoB answer key, 1.0 decode deltas. Also: delete `test/reference/oracle-data-7d6f530/` and point `offence-accuracy.test.ts` back at `packages/data/generated` (its guard test fails when the lock moves); drop `KNOWN_DATA_GAPS` in `tree.test.ts` once the 0.5 codes are legacy fixtures; un-skip the full-engine e2e test.
- [ ] Batch 3: port the 0.26 mechanics from PoB's Calc*.lua into core's TypeScript, renamed and removed gems, hand tables, capability confirmation. Also: Brutality I/II 1.0 stats (`non_skill_base_all_damage_%_to_gain_as_physical`, `support_steel_infusion_elemental_damage_+%_final`) are unmapped; a "legacy roll" match for 0.5 rolls outside 1.0 ranges (today they are text only, drop out of the item score and skip dead-stat and upgrade advice); wire `gemLevelRequirements` in `app/character/page.tsx`; Duelist and Shadow constellation art.
- [ ] Batch 4: Workers Builds patch-day variables (confirm first), non-PoB data, guide content.

## Batch 2 progress

Batch 2 is split in two chats (owner, 2026-12-14).

**Part 1: move the engine into this repo** (branch `claude/focused-planck-lh6z8z`, one draft PR). Done locally and pushed:
- `packages/pob-calc`: disco-pob-calc `6c48496` without its submodule, Pages workflow and lockfile. `vendor/pob2` inside it is a symlink to the repo's `vendor/pob2`; `pinCommit()` and `test/data-fresh.test.mjs` read `vendor/pob2/PIN.json`. README "What changed in the move" lists every change.
- Upstream failures: the five specs (Fox Idol bonding, 2× Darkness Enthroned augments, Corrupting Blood, Flame Breath) fail on stock LuaJIT + busted in an unmodified PoB2 checkout at `3d6df1a`, and upstream's "Run Tests" run 49241882798 on the release commit failed too. Upstream `dev` has no fix. They are in `lua/spec_runner.lua` `upstreamFailures`, tied to `UPSTREAM_FAILURES_PIN` (a pin bump fails the run until re-checked; a listed spec that passes fails its file).
- `test/autoconfig.test.mjs` "being hit is suggested": the 0.26.0 re-save of ninja-default has 75 Armour, so "50% increased Armour if you've been Hit Recently" moved no EHP. The input is now "+3000 to Armour if you've been Hit Recently".
- Local results (cloud container): native build, wasm build (emsdk 4.0.10 installed through the proxy fine), compound spec 47/47, PoB2 specs 63 files 0 failed with 5 upstream failures, parity repo files 7/7, corpus + rule matrix 42/42, autoconfig 23/23 after the fix, model/edit/data-fresh/affix/decode/gem tests green, pack OK (first visit 4.51 MB), shipped-pack parity 7/7, release tarball `pob-calc-3d6df1a….tar.gz` sha256 `25c447c8…` locally (CI's is the one that counts). Engine `test/e2e.test.mjs` (Chromium) not run locally.
- CI: `pob-calc` job in `ci.yml` (path-filtered via the `changes` job's `pobcalc` output) calls the reusable `.github/workflows/pob-calc-build.yml` (PoB2 sync with the shared `pob2-<PIN hash>` cache, emsdk cache, native + wasm, specs, parity, edit/autoconfig/corpus, pack, dist parity, Chromium e2e, release tarball artifact `pob-calc-release`). `pob-calc-release.yml` runs it on a `pob-calc-v*` tag (tag must match PIN.json `manifestVersion`) and publishes the tarball + `.sha256` as a GitHub Release.
- `apps/web/scripts/fetch-pob-calc.mjs`: `repoForTag` maps `pob-calc-vX.Y.Z-N` → this repo, legacy `vX.Y.Z-N` → disco-pob-calc; `--update` writes the lock's `repo`; downloads use `lock.repo`. The lock itself is unchanged.
- Docs: `packages/pob-calc/README.md` (origin, build, test, release, bump), AGENTS.md architecture + commands, `.gitattributes` rules for `third_party/`, `fixtures/`, `web/data/`.

Remaining for part 1: CI green on the draft PR (first run of the `pob-calc` job; watch the emsdk and Chromium steps), then ask the owner before merging; after the merge, ask before pushing `pob-calc-v0.26.0-1` on `main`; once the release is published, update this file.

**Part 2 (done in web audit Phase C1, 2026-12-17):** the lock pins `pob-calc-v0.26.0-1`. `pob2:oracle` changes nothing: only `pob2-1-0` follows PIN.json and its oracles are already at `3d6df1a`; `ninja-default` and `pob2-own` stay pinned at `7d6f530` in `legacy-oracles.json`, because their stored PlayerStats are 0.23.1's and the oracle must reproduce them. For the same reason `oracle-data-7d6f530/` stays: pointing `offence-accuracy.test.ts` at the 1.0 data fails 12 of its 30 checks (e.g. Tempest Bell 40% off), since it then measures the 0.5→1.0 data change, not the mini-calc. It moves when that test gets a 1.0 code (Batch 3). The full-engine e2e skips itself only while the lock and data differ, so it runs now. `ONE_ZERO_CONFIRMED` stays empty (see State). Original plan: `node apps/web/scripts/fetch-pob-calc.mjs --update pob-calc-v0.26.0-1`, `npm run pob2:oracle`, full browser check against the 1.0 Shadow fixture, delete `oracle-data-7d6f530/` and point `offence-accuracy.test.ts` at `packages/data/generated`, un-skip the full-engine e2e test, then tick Batch 2.

Ideas from reviewing `pobredux/pob-redux` (MIT, PoB2 desktop app on real LuaJIT via Rust/mlua) are in `docs/plans/pob-redux-review.md`.

Earlier (before the move):

- [Companion PR #53](https://github.com/Demonad112/POE-2-Companion/pull/53) reads the 0.26 save fields, validates all three weapon-set allocations and includes the owner's shared Shadow export. PoB2 0.26.0 reproduced all 117 exported PlayerStats. The reference fixture supplies the full browser check once the new engine release is pinned.
- [Engine PR #33](https://github.com/Demonad112/disco-pob-calc/pull/33) pins PoB2 0.26.0, regenerates the extracted data and corpus and updates the legacy parity oracle. The native engine matched the LuaJIT legacy snapshot and all 21 skill-group rows.
- The engine CI failed five upstream specs at `3d6df1a`: Fox Idol bonding, two Darkness Enthroned import checks, Corrupting Blood, and Flame Breath. Resolve the engine release blocker before marking either draft ready. [Engine CI](https://github.com/Demonad112/disco-pob-calc/actions/runs/49371647550) · [Upstream CI](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/actions/runs/49241882798)
- The 0.5 accuracy tests still use their original build, data and oracle pins. The 1.0 fixture follows `vendor/pob2/PIN.json` and is regenerated with `npm run pob2:oracle`. Pin the released engine and run the full browser test before merging.

## Where things are

- Extractor source to port (read-only; clone with `git clone --depth 5 https://github.com/Demonad112/upgraded-disco-companion`):
  - `tools/pob2/{headless,snapshot,groups,groups_lib,serve}.lua`, `tools/pob2/export/{bases,constants,lib,mods,skill-levels,skills,tree}.lua`
  - `scripts/pob2/{sync,verify,bump,run,lib}.mjs`, `install-luajit.sh`, plus tests
  - `packages/data/scripts/build-{mod-tiers-pob,pob-skills,skill-levels,tree-pob,monk-gloves,utility-mods}.mjs`, `lib/version.mjs`
  - `vendor/pob2/PIN.json` (format; includes the pinned `testsImage` digest)
- Engine bump procedure: `disco-pob-calc` README, "Bump PoB2". Its step 4 refers to UDC's `pob2:oracle`; after Batch 1 use this repo's.
- PoB 0.23.1 → 0.26.0 deltas: the plan's "PoB delta" section. PoB changelog: `changelog.txt` in the fork, sections 0.24.0 to 0.26.0.

## Gotchas

- `packages/pob-calc/vendor/pob2` is a symlink to `../../../vendor/pob2`. Emscripten's NODEFS cannot mount a symlink as its root, so `test/node-engine.mjs` mounts `realpathSync(...)`. Anything new that mounts it must do the same.
- `pob2:verify` rejects extra files in `vendor/pob2`, so PoB2's `spec/` (and `src/Export/Scripts/`, which one spec loads) live in `packages/pob-calc/build/pob2-full/` (`scripts/checkout-pob2.sh --specs`: copy of vendor/pob2 + a sparse fetch of the pinned commit). `scripts/pob-specs.sh` sets `POB2_VENDOR` to it.
- Run upstream PoB specs on LuaJIT from the PoB checkout root (`busted --lua=luajit ../spec/System/X_spec.lua`): its `.busted` chdirs into `src`. Running from `src/` skips the helper and every test errors with `newBuild` nil.
- emsdk: `packages/pob-calc/scripts/install-emsdk.sh 4.0.10 <dir>` worked through the cloud proxy (~3 min); use the scratchpad as `<dir>` and `source <dir>/emsdk_env.sh` before `native/build.sh wasm`.
- `gh api` cannot read `PathOfBuildingCommunity/PathOfBuilding-PoE2` here, and `add_repo` refuses it while the fork of the same name is attached. Public git fetches work: `git fetch --depth=40 https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2 dev`. Upstream Actions logs need a GitHub sign-in.

- poe2brain is GPL-3.0-only. Use PoB2 (MIT) as the sole source for this upgrade.
- The PoB fork checkout in a session is shallow (60 commits). To diff against the old pin: `git fetch origin 7d6f530cbdab20389ff8bc6ba97a37ac27f74e41 --depth=1`, then `git diff 7d6f530cbdab20389ff8bc6ba97a37ac27f74e41 HEAD -- <path>`. `--shallow-exclude` fails through the proxy.
- `gh api` only reaches repos attached to the session. Attach `disco-pob-calc` with `add_repo` before reading its releases or pushing. Plain `git clone` of public repos works without attaching.
- Cloud containers have no LuaJIT, and Docker is installed but its daemon may not run. `install-luajit.sh` builds LuaJIT from source at PoB's pinned commit (distro LuaJIT can't parse `+=`) and installs lua-utf8 and busted; the environment's setup script runs it. `luarocks install busted` fails there because the proxy 403s github.com archive tarballs (lua-term), not because of the Lua 5.1 ABI; the script falls back to Debian's `lua-busted` behind a `/usr/local/bin/busted` wrapper. `pob2:spec` uses Docker when busted is missing.
- `pob2:sync` is a no-op when `vendor/pob2` verifies (`--force` to refetch); the first real sync takes 8–15 min. CI caches it (`pob2-data` job).
- 0.26 bases are keyed by metadata id and names repeat. Never key anything by base name without de-duplicating it.
- The 0.5 reference codes stay useful as legacy-line fixtures, but once the data is `1_0` their tree check reads stale. That is correct, not a regression.
- Docs-only PRs skip CI (`paths-ignore` in `.github/workflows/ci.yml`).
- Use Explore agents with `model: sonnet` or `haiku` for searching, and keep the main model for design and review.
- `pob2:sync` through the proxy takes 8–15 min. Set `POB2_SYNC_TMP` to scratch and run it in the background.
- PoB 0.26 `HeadlessWrapper` uses `__mainObject__` and `__callbackTable__`; `headless.lua` aliases `launch`.
- `classStarts` labels each start node with the first class by integerId, so three labels changed in 1.0: 50986 Duelist, 44683 Shadow, 54447 Witch.
- PoB's `classes` table lists Abyssal Lich under Witch, but no tree node names it (it uses the Lich wheel): 27 class ascendancies, 26 wheels.
- Oracles and `offence-accuracy` follow the engine lock, not PIN.json, until Batch 2.
- Mod stat ids come from pinned PoB2. The exporter leaves 68 mods with `stats: []` and logs their reasons during `npm run data:build`. This includes 21 flat life-regen mods whose displayed per-second text loses precision.
- The build verifies the vendored files against the pin before exporting. Exported hybrid stat groups follow PoB's displayed line order, and legacy base names use their canonical base's spawn tags.
- PoB's StatDescriber prints signed decimal ranges with `%d`. The exporter permits a same-shape render specifically for that truncation. Export scripts run from `vendor/pob2/src`; load other exporters from `L.pob.root`.
- If a PoB checkout has the pinned commit, copy the files listed in `vendor/pob2/PIN.json` from that revision and run `npm run pob2:verify` to avoid a full sync.
- After #50 merges, retarget #51 to `main` and let its `pob2-data` job compare the full generated directory. See `drop-repoe-handoff.md`.
- PoB 0.26 still ships `TreeData/0_5`, so 0.5 codes still load in PoB.
- `LIVE_PATCH` defaults to the data's `gameVersion`, so a data bump moves the site's live line by itself.
- `gear-score-reference.test.ts` goldens update with `UPDATE_GOLDEN=1`, not `-u` (the worker's argv has no `-u`).
- Local e2e in a cloud container: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to the installed Chromium path. Build with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` for import fixtures.
