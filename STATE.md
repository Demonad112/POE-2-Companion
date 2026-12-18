# STATE

Last verified on `main` @ `c6fe52c` (2026-12-18). Keep this file current at the end of every merged PR so new sessions can start without re-auditing history.

## Live State at a Glance
- **Site / Worker:** `poe2-companion` on Cloudflare Workers Builds (`main`). `preview_urls: true`, isolated preview D1 `poe2-shares-preview` (`0bd40ae9-…`), prod D1 `poe2-shares` (`c32f66a9-…`, migrations `0001`–`0002`), KV `poe2-cache` bound as `CACHE`.
- **Game data:** PoB2 `0.26.0` (`3d6df1a`), game `1.0.0`, tree `1_0`, in-repo extractor (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`). No RePoE; PoB2 (MIT) is the sole data source.
- **Browser PoB engine:** **ON.** `apps/web/pob-calc.lock.json` pins `pob-calc-v0.26.0-1` (`3d6df1a`, matching the data, `engineMatchesData === true`). Source lives in-repo at `packages/pob-calc`.
- **poe.ninja URL import:** **OFF** (`NINJA_IMPORT_BLOCKED = true`, `apps/web/src/lib/proxy.ts:31`). Build-site link import (`/api/pob-link`) is live in prod; unset in Previews.
- **1.0 reference builds (#81):** 5 poe2db codes stored byte-for-byte in `packages/core/test/pob2/poe2db-1-0/` (Shadow 22 Fire Trap, Smith of Kitava 99 Shield Wall, Lich 96 Despair, Lich 96 Essence Drain, Oracle 90 Detonate Dead). Not wired into tests, oracles, or UI yet.
- **CI:** `build-web` builds once and runs `npm run js-budget -w @poe2/web` (no Lighthouse CI); 4 e2e shards download `web-out`. `a11y.spec` covers WCAG 2.0/2.1/2.2 A/AA + 404, Ctrl K dialog, mobile More/Menu sheets.
- **Repo cleanup (2026-12-18):** `.github/dependabot.yml` deleted (`c6fe52c`; PR `#82` still open), `.claude/hooks/{block-generated,rebuild-core}.mjs` deleted, `.claude/skills/cloudflare-ops` deleted (removed dead pointer from `CLAUDE.md`).

## Completed Tracks
- **Gilded Atlas v2 redesign:** PRs #56–#61 (all screens + Home + Character Overview). Source of truth: `apps/web/DESIGN.md` and `apps/web/TASTE.md`.
- **1.0 League & Campaign/Endgame content:** Conquerors of Wraeclast (#62), campaign 1.0 rewards/routes/bench (#63, #64, #66, #67), 1.0 primer & Duelist/Shadow on `/start` (#65), endgame 1.0 Atlas points (#68), `poe2-ui` plugin (#69).
- **Cloudflare follow-ups:** T1 docs, T2 `/api/pob-link` hit/miss logging (#11), T3 isolated preview builds (#12–#13). Runbook: `docs/runbooks/cloudflare.md`.
- **PoB 1.0 Upgrade:** Batch 0 (decisions), Batch 1 (in-repo extractor + 0.26 data, #50), Batch 2 (engine in `packages/pob-calc` + `pob-calc-v0.26.0-1` lock re-pin, #73).
- **Web Audit (2026-12):** A (#72), B1–B4 (#71), C1 (#73), C2–C4 (#74), D1 & D3–D6 (#75), E (#76), F1–F5 (#80), F6–F7 (#78; F8 later removed in `c6fe52c`), F10 & F12 (#79). Dropped items recorded in `docs/plans/web-audit-2026-12.md`.

## Open Work

### 1. PoB 1.0 Upgrade — Batch 3 & 4 (`docs/plans/pob-1-0-upgrade.md`)
- [ ] Port PoB `0.26` mechanics to `@poe2/core`: Guard pool (Guard → ES → Ward → Life), Runic Ward regen/cost, block formula, Critical Weakness per stack, Inevitable crits, Decay, ailment durations/bleed rate, leech rework, jewel radius `0.84`, trap limit.
- [ ] Map unmapped Brutality I/II 1.0 stats; update renamed/removed gems (Brutality III → Pure Brutality) & hand tables (`SOUL_CORE_*`, `waystone`, `BASE_SLUGS`, `compare-target`, `bases`, `trade-stat-map`, `trade2-stats.json`).
- [ ] Legacy-roll match for 0.5 rolls outside 1.0 ranges; wire `gemLevelRequirements` in `app/character/page.tsx`; add `sharedGuardAbsorb` to `engineAgreement`; Duelist & Shadow constellation art.
- [ ] Replace `packages/core/test/reference/oracle-data-7d6f530/` and re-point `offence-accuracy.test.ts` at `packages/data/generated` using the 1.0 fixtures from `#81`; fill `ONE_ZERO_CONFIRMED` per verified check; drop `KNOWN_DATA_GAPS` in `tree.test.ts`.
- [ ] Batch 4 (owner confirm first): Workers Builds patch-day vars (`NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES`, `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED`) + non-PoB data (`atlas-tree.json`, `monster-stats.json`).

### 2. Web Audit — Remaining Items (`docs/plans/web-audit-2026-12.md`)
- **F9 (owner picks build):** "Try an example character" button on `/character` — 5 poe2db 1.0 codes already committed in `packages/core/test/pob2/poe2db-1-0/`.
- **F11 (owner decision):** Discord/Reddit OG previews on `/character/<id>` via Worker `HTMLRewriter` (default: omit character name).
- **F13 (owner/content):** 1.0 re-rank of the 6 starter builds (plus Duelist/Shadow) and Farm tiers (`lib/patch.ts:99`).
- **Optional / unspecced:** B5 (`/builds` single patch pill), D2 (Cinzel preload — unmeasured), PX8 (11px → 12px bump), Phase E Ideas (progress export/QR, snapshot diff, boss matrix, compact toggle, `share_target` callout).

### 3. Optional Follow-ups & Hygiene
- [ ] Close or handle Dependabot PR `#82`.
- [ ] Verify `pob2-data` CI job no longer sets `REPOE_MODS` or excludes `mod-tiers.json`/`bases.json`.
- [ ] `docs/plans/pob-redux-review.md`: optional `patches/pob2/*.patch` queue in `pob2:sync` + larger 1.0 golden corpus.
- [ ] Optional live Cloudflare check (ask first): verify KV hit & negative-cache write on `/api/pob-link`.

## Key Gotchas (Do Not Re-learn)
- `packages/pob-calc/vendor/pob2` is a symlink to `../../../vendor/pob2`; Emscripten NODEFS must mount `realpathSync(...)`.
- Never `wrangler versions upload` a test build — with `preview_urls: true`, it uses prod bindings. Test branches via `wrangler preview` only.
- Previews inherit **no** bindings/vars from top level; new Worker bindings/vars must be duplicated under `previews`, and D1 migrations must be applied to `poe2-shares-preview` manually.
- `poe2brain` is GPL-3.0-only. Keep this repo MIT — use PoB2 (MIT) only.
- 0.26 `itemBases` are keyed by metadata id (names repeat); never key by bare base name.
- `LIVE_PATCH` defaults to `version.json` `gameVersion`; `dataStatus.ts` `gameDataState` follows `treeVersion` automatically.
- `gear-score-reference.test.ts` goldens update with `UPDATE_GOLDEN=1`, not `-u`.
- Local e2e: build with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` and set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

## Owner Decisions (Locked)
- Core TypeScript stays the calculator; browser PoB engine is the answer key.
- Gilded Atlas v2: site-wide shared re-skin, live constellation sky/astrolabe on every page (`starmap.svg` only in Home hero + CharBanner), Home keeps `LastCharacterCard` + `DataStatusList`, no fake data for empty mockup slots.
- Breakpoints use range syntax `(width >= N)` / `(width < N)` (single primary breakpoint at 980px).
- Keep ninja dead code (~2.4 KB gzip on `/character`) until `NINJA_IMPORT_BLOCKED` can flip back.
- Keep 21 life-regen mods in `unresolvedStatIds` (per-second text floors).

## Resume Prompt
> Read `STATE.md` and `AGENTS.md`. Web audit phases A–E, F1–F8 (note: Dependabot removed in `c6fe52c`), F10, and F12 are done, and the browser PoB engine is back on (`pob-calc-v0.26.0-1`). Five 1.0 poe2db reference builds are in `packages/core/test/pob2/poe2db-1-0/`. Ask the owner which track to run next: (1) PoB 1.0 Batch 3 (`docs/plans/pob-1-0-upgrade.md`), or (2) remaining Web Audit owner items F9/F11/F13 (`docs/plans/web-audit-2026-12.md`).
