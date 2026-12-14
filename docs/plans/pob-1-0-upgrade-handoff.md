# Handoff: PoE2 1.0 / PoB2 0.26.0 upgrade

Plan: `docs/plans/pob-1-0-upgrade.md`. State as of 2026-12-14. Update this file at the end of every batch.

## State

| Piece | Value | Target |
|---|---|---|
| Generated data (`packages/data/generated/version.json`) | PoB2 0.23.1 `7d6f530`, game 0.5.5, tree `0_5` | PoB2 0.26.0 `3d6df1a`, game 1.0.0, tree `1_0` |
| Engine lock (`apps/web/pob-calc.lock.json`) | `v0.23.1-1` / `7d6f530` | `v0.26.0-1` / `3d6df1a` |
| `disco-pob-calc` `main` | `vendor/pob2` at v0.25.0 `9a094f8`, latest tag `v0.23.1-1` | `3d6df1a`, tag `v0.26.0-1` |
| Extractor | in `Demonad112/upgraded-disco-companion` | ported to this repo (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`) |
| 1.0 reference code | none (`packages/core/test/reference/pob2-1-0/` holds a README) | the user's code, pasted at the start of Batch 2 |
| `ONE_ZERO_CONFIRMED` | empty | confirmed checks only |
| PoB fork `Demonad112/PathOfBuilding-PoE2` | `dev` = upstream v0.26.0 | no change needed |

## Batches

- [x] Batch 0: plan and this handoff.
- [ ] Batch 1: extractor in-repo, regenerate PoB-derived data at 0.26.0, core tables follow data, engine gated on `pinCommit === pobCommit`.
- [ ] Batch 2: engine bump and `v0.26.0-1` tag (Claude may push the tag), 1.0 fixtures from the user's code, 1.0 decode deltas.
- [ ] Batch 3: 0.26 mechanics in core, renamed and removed gems, hand tables, capability confirmation.
- [ ] Batch 4: Workers Builds patch-day variables (confirm first), non-PoB data, guide content.

## Where things are

- Extractor source to port (read-only; clone with `git clone --depth 5 https://github.com/Demonad112/upgraded-disco-companion`):
  - `tools/pob2/{headless,snapshot,groups,groups_lib,serve}.lua`, `tools/pob2/export/{bases,constants,lib,mods,skill-levels,skills,tree}.lua`
  - `scripts/pob2/{sync,verify,bump,run,lib}.mjs`, `install-luajit.sh`, plus tests
  - `packages/data/scripts/build-{mod-tiers-pob,pob-skills,skill-levels,tree-pob,monk-gloves,utility-mods}.mjs`, `lib/version.mjs`
  - `vendor/pob2/PIN.json` (format; includes the pinned `testsImage` digest)
- Engine bump procedure: `disco-pob-calc` README, "Bump PoB2". Its step 4 refers to UDC's `pob2:oracle`; after Batch 1 use this repo's.
- PoB 0.23.1 → 0.26.0 deltas: the plan's "PoB delta" section. PoB changelog: `changelog.txt` in the fork, sections 0.24.0 to 0.26.0.

## Gotchas

- The PoB fork checkout in a session is shallow (60 commits). To diff against the old pin: `git fetch origin 7d6f530cbdab20389ff8bc6ba97a37ac27f74e41 --depth=1`, then `git diff 7d6f530cbdab20389ff8bc6ba97a37ac27f74e41 HEAD -- <path>`. `--shallow-exclude` fails through the proxy.
- `gh api` only reaches repos attached to the session. Attach `disco-pob-calc` with `add_repo` before reading its releases or pushing. Plain `git clone` of public repos works without attaching.
- Cloud containers have no LuaJIT, and Docker is installed but its daemon may not run. `install-luajit.sh` builds LuaJIT from source at PoB's pinned commit (distro LuaJIT can't parse `+=`) and installs lua-utf8 and busted; the environment's setup script runs it. `luarocks install busted` fails there because the proxy 403s github.com archive tarballs (lua-term), not because of the Lua 5.1 ABI; the script falls back to Debian's `lua-busted` behind a `/usr/local/bin/busted` wrapper. `pob2:spec` uses Docker when busted is missing.
- `pob2:sync` is a no-op when `vendor/pob2` verifies (`--force` to refetch); the first real sync takes 8–15 min. CI caches it (`pob2-data` job).
- PoB 0.26 skill files `return function(skills, mod, flag, skill)`; the exporters call it (`export/skills.lua`, `export/skill-levels.lua`). Before that fix `pob-skills.json` came out with 0 supports and 0 actives.
- State of the data: `build-pob-skills`, `build-skill-levels` and `build-tree-pob` rebuild deterministically at 0.26.0 here, but `packages/data/generated` is still 0.5.5 on this branch, so `data-stamp.test.mjs` (2 tests), `dataSanity` and the `pob2-data` job are red until Batch 1 commits the regenerated data. `build-mod-tiers-pob` needs RePoE, which has no pinned URL yet.
- 0.26 bases are keyed by metadata id and names repeat. Never key anything by base name without de-duplicating it.
- The 0.5 reference codes stay useful as legacy-line fixtures, but once the data is `1_0` their tree check reads stale. That is correct, not a regression.
- Docs-only PRs skip CI (`paths-ignore` in `.github/workflows/ci.yml`).
- Use Explore agents with `model: sonnet` or `haiku` for searching, and keep the main model for design and review.
