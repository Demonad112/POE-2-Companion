# Review: pobredux/pob-redux, and what to borrow

Reviewed 2026-12-14 at `a2f6b33` (v0.9.25). MIT ("Copyright (c) 2026 Judd"), so code and patches can be reused with attribution.

## What it is

A Tauri desktop app (Svelte UI, Rust backend) for PoE1 and PoE2 builds that runs PoB Community's own Lua for every number.

- **Engine** (`crates/pob-engine`): PoB's Lua under **real LuaJIT** through `mlua` (`luajit`, `vendored`). `lua/host.lua` is a headless SimpleGraphic host whose file, compression and process services call into Rust. `lua/bridge.lua` is a JSON bridge into PoB internals. `pool.rs`/`worker.rs` keep a pool of booted engines. `cache.rs` keeps a compiled-bytecode cache keyed by install and file stamps. `pobctl` is the CLI.
- **Sync** (`crates/pob-sync`, `pob-sync.toml`): copies a PoB checkout pinned by commit (PoE2 `3d6df1a`, the same pin as ours) into the app's resources, then applies `patches/<game>/*.patch` with `git apply`. It recopies every touched file first, so re-runs are idempotent. The patch list is recorded in the output.
- **Patch queue** (`patches/poe2`, 13 patches on `3d6df1a`): unmerged upstream PRs and their own 1.0 fixes. Examples: remaining 1.0 gems and trap tools (10.8k lines incl. ModCache), 48 new 1.0 uniques (upstream PR #2756), a skill's own attack-speed-final added to the gem's multiplier (upstream PR #2772), derived melee/spell/projectile/area flags, an unpicked choice passive no longer applying all its options, 1.0 campaign passive-point quests, Surpassing chance-to-Pierce wording, and a ModCache regeneration.
- **Golden corpus** (`golden/poe2.json`, `golden/poe1.json`): curated stats for **3,458 real builds**. The corpus lives in a private repo, `pobredux/corpus`, because it holds player names, and is referenced by commit. Every baseline records the PoB commit, the applied patch list and the corpus commit. `pobctl golden … --baseline … --check` runs in CI (`--core` = a fast stage that still covers every gem, unique, mod and tree feature in the corpus). `golden:accept` rewrites the baseline.

## What we should take

1. **A large real-build golden corpus (highest value).** Our answer key is 2–3 reference codes plus synthetic corpus edits. They keep ~3.5k real builds and diff curated stats on every change. For us: a `packages/core/test/corpus/` (or a private repo, like theirs) of a few hundred public 1.0 codes from poe.ninja/pobb.in. Generate expected stats with headless PoB (`npm run pob2:oracle`, LuaJIT), record `pobCommit` and the corpus commit in the baseline, and have CI check (1) the wasm engine against it (parity at scale, which is what would catch PUC-vs-LuaJIT gaps) and (2) core's TypeScript against it with per-stat tolerances (Batch 3's `ONE_ZERO_CONFIRMED` evidence). Also adopt their "core stage": pick the minimal subset that covers every gem, unique, mod and tree feature in the corpus, for PRs; run the full set on pin bumps.
2. **A patch queue on top of the PoB pin, instead of "never edit vendor/pob2".** Today we can only list upstream failures. A `patches/pob2/*.patch` applied by `pob2:sync` (recorded in PIN.json, with every touched file recopied first) would let us ship 1.0 fixes before upstream merges them. Their 13 PoE2 patches apply to our exact pin and are MIT. 0006 (1.0 gems), 0010 (1.0 uniques), 0011 (attack speed final), 0012 (skill flags) and 0015 (choice passives) change numbers for 1.0 builds. Check 0011 and 0012 against our Flame Breath upstream failure. Cost: `pob2:verify`, the data extractor, the engine pack and the oracles must all read the patched tree, and every PoB bump must rebase the queue.
3. **A boot cache for compiled Lua.** Their `cache.rs` stores compiled chunks keyed by file stamp. Our `pack.mjs` already measured bytecode packs as larger and only ~0.65 s faster, so this matters less in the browser. Revisit only if boot time becomes a complaint.
4. **Record the applied patch list and the corpus commit in every oracle/baseline**, as `golden/poe2.json`'s `pob` block does. Our oracles record only the PoB commit.

## What not to take

- **LuaJIT itself.** We can't use it in the browser: LuaJIT's interpreter is hand-written assembly (DynASM) with no wasm target, so the PUC 5.2 + patches approach stays. Their LuaJIT path is what our `pob2:oracle` already does in CI.
- **The agent/MCP/assistant, Tauri app, plugins and art pipeline.** These are out of scope for an analysis site.

## Suggested order

1. Finish Batch 2 part 1 (engine in repo) and part 2 (lock bump, oracles) as planned.
2. A small issue: a patch queue in `pob2:sync` + PIN.json, starting with no patches. Then evaluate their 0011/0012/0015/0006/0010 one at a time, each with an oracle diff.
3. Batch 3 enabler: a 1.0 build corpus (public codes only, source URL per code) with a curated-stats baseline, checked by both the wasm engine and core.
