# STATE

Last verified on `main` @ `8591e53` (2026-12-20, after PRs #83–#111; Atlas data line updated in the 1.0.0c Atlas refresh). Keep this file current at the end of every merged PR so new sessions can start without re-auditing history.

## Live State at a Glance
- **Site / Worker:** `poe2-companion` on Cloudflare Workers Builds (`main`). `preview_urls: true`, isolated preview D1 `poe2-shares-preview` (`0bd40ae9-…`), prod D1 `poe2-shares` (`c32f66a9-…`, migrations `0001`–`0002`), KV `poe2-cache` bound as `CACHE`.
- **Game data:** PoB2 `0.26.0` (`3d6df1a`), game `1.0.0`, tree `1_0`, in-repo extractor (`tools/pob2`, `scripts/pob2`, `packages/data/scripts`). No RePoE; PoB2 (MIT) is the sole data source.
- **Browser PoB engine:** **ON.** `apps/web/pob-calc.lock.json` pins `pob-calc-v0.26.0-1` (`3d6df1a`, matching the data, `engineMatchesData === true`). Source lives in-repo at `packages/pob-calc`.
- **poe.ninja URL import:** **OFF** (`NINJA_IMPORT_BLOCKED = true`, `apps/web/src/lib/proxy.ts:31`). Build-site link import (`/api/pob-link`) is live in prod; unset in Previews.
- **1.0 reference builds (#81):** 5 poe2db codes stored byte-for-byte in `packages/core/test/pob2/poe2db-1-0/` (Shadow 22 Fire Trap, Smith of Kitava 99 Shield Wall, Lich 96 Despair, Lich 96 Essence Drain, Oracle 90 Detonate Dead). They are the `/builds` list (F13): metadata in `apps/web/src/data/starterBuilds.ts`, one row per code file (unit test checks the files exist). Copies with PoB oracles in `packages/core/test/reference/poe2db-*/` (PR 5).
- **CI:** `build-web` builds once and runs `npm run js-budget -w @poe2/web` (no Lighthouse CI); 4 e2e shards download `web-out`. `a11y.spec` covers WCAG 2.0/2.1/2.2 A/AA + 404, Ctrl K dialog, mobile More/Menu sheets.
- **Repo cleanup (2026-12-18):** `.github/dependabot.yml` deleted (`c6fe52c`; PR `#82` replaced by finish-1-0 PR 1 (#88, merged)), `.claude/hooks/{block-generated,rebuild-core}.mjs` deleted, `.claude/skills/cloudflare-ops` deleted (removed dead pointer from `CLAUDE.md`).

## Completed Tracks
- **Gilded Atlas v2 redesign:** PRs #56–#61 (all screens + Home + Character Overview). Source of truth: `apps/web/DESIGN.md` and `apps/web/TASTE.md`.
- **1.0 League & Campaign/Endgame content:** Conquerors of Wraeclast (#62), campaign 1.0 rewards/routes/bench (#63, #64, #66, #67), 1.0 primer & Duelist/Shadow on `/start` (#65), endgame 1.0 Atlas points (#68), `poe2-ui` plugin (#69).
- **Cloudflare follow-ups:** T1 docs, T2 `/api/pob-link` hit/miss logging (#11), T3 isolated preview builds (#12–#13). Runbook: `docs/runbooks/cloudflare.md`.
- **PoB 1.0 Upgrade:** Batch 0 (decisions), Batch 1 (in-repo extractor + 0.26 data, #50), Batch 2 (engine in `packages/pob-calc` + `pob-calc-v0.26.0-1` lock re-pin, #73).
- **Web Audit (2026-12):** A (#72), B1–B4 (#71), C1 (#73), C2–C4 (#74), D1 & D3–D6 (#75), E (#76), F1–F5 (#80), F6–F7 (#78; F8 later removed in `c6fe52c`), F10 & F12 (#79), F9 & B5 (#84), F13 /builds re-rank (#95: owner's 5 1.0 codes, rough rank on 2026-12-18 from poe.ninja usage, ConquestCapped, KeenGamer, ARPG Meta). Dropped items recorded in `docs/plans/web-audit-2026-12.md` and `docs/plans/finish-1-0.md` §4.
- **1.0 prep (#84):** `gemLevelRequirements` wired into `/character` (attack gems; spells fall back to level compare), Mirage Archer → Projected Mirage comments.

## Open Work

**Single source of order: `docs/plans/finish-1-0.md`** (status table with file:line evidence, PRs 1–7, Gemini batch G, owner step).

- **S1 (Sonnet):** PR 1 dependency updates replacing #82 (+ NavBar view-transition fix), PR 2 F11 share previews (#89; character name added 2026-12-18), PR 3 Soul Core limits from PoB `ModRunes.lua`. **Done** (#88, #89, #92).
- **PR 1 (merged, #88):** replaces Dependabot #82 with the safe bumps (Next 16.5.1, vitest 5.1.2, playwright 1.66, …; TS 5.9 and @types/node 22 stay) and fixes the NavBar view-transition race (skipped transitions no longer throw; no second transition while one is active). #82 is closed.
- **PR 4 (merged):** support stats with no own `statMap` entry take PoB's global `Data/SkillStatMap.lua` mapping (`pob-skills.json` effects marked `global`); core reads `ElementalDamage` MORE, `DamageGainAs*`, `*Penetration` BASE and attack/cast-flagged `Speed` from them. Brutality I/II, Elemental Penetration now valued; supports with unmapped stats 427 → 302.
- **PR 5 (merged):** the 5 poe2db 1.0 codes have PoB oracles under `packages/core/test/reference/poe2db-*/`; `offence-accuracy.test.ts` runs on them with the 1.0 data. No 1.0 code meets the 25% main-skill bar: 5 mains are spells/traps/granted skills core does not estimate, Smith's Shield Wall is −96% (shield-armour damage + Resolute Technique not modelled). `oracle-data-7d6f530` and `helpers/oracle-data.ts` deleted; 0.5 codes and `legacy-oracles.json` stay (many tests read them).
- **PR 6 (merged):** Guard: `defense.guard` from PoB `sharedGuardAbsorb` (typed Guard is not exported by PoB), listed first in `effectivePool` (PoB spends it first, `CalcDefence.lua:515-581`); only the Oracle Detonate Dead code has it (304). Inevitable Critical Hits (Oracle notable Forced Outcome): parsed as PoB's flag, `offence/pass.ts` applies PoB's re-roll loop (`CalcOffence.lua:4072-4101`) as a rounded less crit bonus and 100% crit. No golden moved.
- **PR 7 (merged):** `monster-stats.json` is built by `npm run data:build` (`build-monster-stats.mjs`): life, physical damage, armour, evasion, accuracy, ailment and poise thresholds from PoB `Data/Misc.lua:6-15` (life and damage byte-equal to the old RePoE values); map levels (`tiers`, `enemyLevels`, `mapLevels`, `mapsByLevel`) from the committed input `packages/data/sources/monster-map-levels.json`, which has no PoB source. Added to `version.json` `artifacts`.
- **S2 (Opus): done.** PRs 4–7 merged (#96–#99). Batch G can start (finish-1-0 §5 prompt).
- **G (Gemini, after S2):** 1.0 atlas tree builder, `trade2-stats.json` refetch, G3 rest of F13 (Duelist/Shadow starters in `startClasses.ts`, Farm tiers; proposal first). `/builds` is done (#95).
- **G1 (`gemini/atlas-tree-1-0`, #101):** adds `packages/data/scripts/build-atlas-tree.mjs` (`build:atlas-tree`) for poe2db 1.0 (`Atlas-1.0`, 282 nodes / 307 edges) and updates `atlasTree.ts`, `trapNodes.ts`, `endgameUpdate.ts`, `strategies.ts`, `roadmap.ts`, and atlas tests for 1.0 renames/removals; `packages/data/generated/atlas-tree.json` snapshot committed (02611c9).
- **Atlas 1.0.0c refresh (2026-12-20):** `packages/data/sources/atlas-tree-patches.json` holds official node changes newer than the poe2db 1.0 snapshot; `build-atlas-tree.mjs` applies them after building (`--reapply` patches the committed artifact without refetching; fails loudly if a node or line no longer matches) and lists them in the artifact's `patches`. Desert Adept (53605) now carries its 1.0.0c effect (GGG 1.0.0c notes, post 12865). No other Atlas node text changed in GGG's notes through 1.0.0c. Arbiter repeat-kill points are confirmed by GGG (1.0.0b Hotfix 2, post 9380); Output Lag's 3 per kill stays Pro-only and unverified.
- **G2 (`gemini/trade2-stats`, #100, merged):** adds `packages/data/scripts/fetch-trade2-stats.mjs` for 1.0.0 trade2 stats (+1,285 / −118 stat IDs vs 0.5.5); `packages/data/trade2-stats.json` snapshot committed (02611c9); the script now exits 1 on zero entries.
- **G3 (`gemini/f13-proposal`, #102, merged):** `docs/plans/f13-proposal.md` proposing 1.0 starter ranks for all 10 classes (including Duelist/Shadow) and 1.0 farm tiers for `strategies.ts`; approved and applied 2026-12-19 (starter ranks on `/start`, 1.0 farm tiers; `TIER_LIST_PATCH` now `1.0`; flagged rows stay unranked on 0.5.x).
- **Basic/Pro detail (foundation):** site-wide `detailMode` (`apps/web/src/lib/detailMode.ts`, key `poe2-endgame-companion:detail:v1`, default Basic) with `<Detail>`, `<ProOnly>`, `<DetailToggle>` (`components/shared/Detail.tsx`); switch in the header Menu and on `/start`; reference rows on `/start` §3 (loot filters). Copy rules: DESIGN.md "Basic and Pro copy". Start, Campaign, Builds and Trade search adopt the mode in #109.
- **Release guidance (2026-12-19):** Home and What’s New separate the externally checked 1.0.0c Hotfix 5 from the December 14 1.0.0 data snapshot and the browser PoB pin. Campaign uses the Sanguar names and preserves legacy search and tick IDs. Start documents both account filter paths. Merged in #110.
- **Build catalog:** Direct 1.0 creator guides with campaign progression use the starter stage. The five original PoB snapshots keep their IDs in leveling and endgame. Best-in-slot stays empty pending evidence. Campaign reward links are separate from ticks, and the Venom Draught and Shark Fin swap claims are provisional.
- **Campaign evidence pass (B3):** tracker totals count confirmed rows only (22 weapon set points, 100 Spirit); Doryani's reported +2 (Act 6) is shown apart until a live check. Choice bonuses are never added. Act 5 and Act 6 reward rows carry dated GameRiv reference links (`CampaignStep.links`, not objectives). Venom and Shark Fin swaps stay unverified: no official note, and the official forum thread has no staff answer.
- **Farm hold (Run 1, `fix/poe2-hide-farm`):** `FARM_PUBLIC = false` in `apps/web/src/lib/farmAvailability.ts` hides Farm from nav, footer, Home, search, sitemap, 404, companion, Builds and the install shortcuts; `/dashboard/` renders only a holding page (Checklist + Atlas links). Planner source, data and saved loadouts are untouched; planner e2e specs skip while it is false. Flip it (and restore the manifest shortcut) when the 1.0 farm rules are verified.
- **Mobile/a11y polish (B7, 2026-12-20):** reduced motion keeps short colour/opacity feedback and drops movement (globals.css); Character tabs fade at the edge while more tabs are off-screen (`useScrollFade`); `--z-*` layer scale in `tokens.css` (tab bar above the Atlas step bar); phone tab labels stay 12px at 280px; v2.css and the other stray hex literals are named tokens; relic star chart focus is a 2px ring. Atlas list-first and the bottom-nav restructure stay held.
- **Owner:** clear stale `NEXT_PUBLIC_LIVE_PATCH` / `NEXT_PUBLIC_LEAGUES` / `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` overrides in Workers Builds (prod + Previews); code defaults are already 1.0. Optional live KV check on `/api/pob-link` (runbook §3).
- **Watch:** PoB2 fork `dev` is 11 commits past the pin (Fox Idol, Flame Breath, Corrupted Blood, Enfeeble fixes). Re-pin data + engine + oracles together on the next release tag (runbook §1).
- **Dropped (2026-12-18):** D2, PX8, Phase E ideas, patch queue + golden corpus, Duelist/Shadow constellation art, legacy-roll matching. Obsolete: block/ailment/leech/radius/trap/Decay ports (PoB engine supplies them), `ONE_ZERO_CONFIRMED` (gates only a newer line now), one-zero e2e, `KNOWN_DATA_GAPS` (removed in #53).

## Key Gotchas (Do Not Re-learn)
- `packages/pob-calc/vendor/pob2` is a symlink to `../../../vendor/pob2`; Emscripten NODEFS must mount `realpathSync(...)`.
- Never `wrangler versions upload` a test build — with `preview_urls: true`, it uses prod bindings. Test branches via `wrangler preview` only.
- Previews inherit **no** bindings/vars from top level; new Worker bindings/vars must be duplicated under `previews`, and D1 migrations must be applied to `poe2-shares-preview` manually.
- `poe2brain` is GPL-3.0-only. Keep this repo MIT — use PoB2 (MIT) only.
- 0.26 `itemBases` are keyed by metadata id (names repeat); never key by bare base name.
- `LIVE_PATCH` defaults to `version.json` `gameVersion`; `dataStatus.ts` reports the artifact patch and tree line against the separately checked game patch.
- `gear-score-reference.test.ts` goldens update with `UPDATE_GOLDEN=1`, not `-u`.
- PR #82's 404 e2e failure (`Transition was skipped`) is deterministic on both projects, not a flake: it surfaced with the Next 16.5.1 bump; Next only starts view transitions through React `<ViewTransition>` (unused here), so the skipped transition was our own `document.startViewTransition` in `NavBar.tsx` `useRouteTransitions` with unhandled rejections. Fixed in PR 1. TypeScript 7 breaks typescript-eslint; stay on 5.9.x.
- Core reads defence, block, ailment and DoT values from PoB output; port a PoB mechanic into core only when a core calc consumes it.
- Local e2e: build with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` and set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

## Owner Decisions (Locked)
- Core TypeScript stays the calculator; browser PoB engine is the answer key.
- Gilded Atlas v2: site-wide shared re-skin, live constellation sky/astrolabe on every page (`starmap.svg` only in Home hero + CharBanner), Home keeps `LastCharacterCard` + `DataStatusList`, no fake data for empty mockup slots.
- Breakpoints use range syntax `(width >= N)` / `(width < N)` (single primary breakpoint at 980px).
- Keep ninja dead code (~2.4 KB gzip on `/character`) until `NINJA_IMPORT_BLOCKED` can flip back.
- Keep 21 life-regen mods in `unresolvedStatIds` (per-second text floors).
- F11 previews show character name (when the import has one), class, ascendancy, level and main skill; never the account (owner changed this 2026-12-18). F13: `/builds` is the owner's 5 supplied 1.0 builds, roughly ranked (#95, owner's call 2026-12-18); the rest of F13 (starter ranks for all 10 classes, Farm tiers) is applied from Gemini's G3 proposal (2026-12-19). Batch 4 goes full: monster tables from PoB, trade stats refetched, 1.0 atlas tree.

## Resume Prompt
> Read `STATE.md`, `AGENTS.md` and `docs/plans/finish-1-0.md`. Pick the first PR in finish-1-0 §2 that is not merged, use the matching prompt in §5, and follow its Files, Tests and Done. Update this file when it merges.
