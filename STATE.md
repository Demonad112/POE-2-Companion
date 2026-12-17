# STATE

## Current work: web audit fixes (plan approved 2026-12-17)

Plan: `docs/plans/web-audit-2026-12.md`. It cross-checks two external audits against the source: confirmed defects, refuted claims, and minimal tasks per phase. One PR per phase. UI phases need a green e2e run.

| Phase | Scope | Status |
|---|---|---|
| A | Quick defects: whats-new mobile list, nav active state, /builds SSR, placeholder build CTA, character error placement, select 16px, sw.js DATA_FILES, userscript @match, text-wrap | ✅ done (#72) |
| B | Patch-labelling pass: 0.5.x content under 1.0 labels (hero vs farm card, /start badge, 26/28 rewards, Meta builds 0) | ✅ B1–B4 done (B5 skipped: it touches `BuildPicker.tsx`, which Phase A also changes) |
| C1 | Engine re-pin to `pob-calc-v0.26.0-1` (Batch 2 part 2) | ✅ done (#73); `oracle-data-7d6f530/` kept and `ONE_ZERO_CONFIRMED` left empty, reasons in the pob-1-0 handoff |
| C2–C4 | /character engine/data line, one disabled-checks list, ItemBuilder staleReason | ✅ done (#74): `CharacterStatus` under the banner; core `disabledChecks`/`treeMismatchText`; `OneZeroNotice` retired, `EngineStatus` moved to banner level |
| D | /checklist lazy panels, Cinzel preload, rem font tokens, Ctrl K, atlas overlay, /trade skeleton | ✅ D1, D3–D6 done (#75); D2 not done (LCP not measured, so Cinzel stays unpreloaded) |
| E | Backlog: sitemap `lastModified`, WebApplication JSON-LD, per-site build-link id shapes, breakpoint syntax, ninja dead-code size | ✅ done (#76); the plan's "Ideas" line (progress export/QR sync, snapshot diff, boss matrix, compact toggle, share_target callout) is unspecced feature work, not started |
| F | New findings after Phase E: status rows, /builds date, one route list, offline page, CI build-once, JS budget, axe coverage, Dependabot, example character, share previews, one paste box, 1.0 content refresh | ✅ owner picked F1–F8, F10, F12 (2026-12-17): F1–F5 done (#80), F6–F8 done (#78), F10, F12 done (#79); F9, F11, F13 wait on owner input |

Key facts:
- **The browser PoB engine is back on** (C1): `pob-calc.lock.json` pins `pob-calc-v0.26.0-1` (3d6df1a), the same PoB2 commit as the data, so `engineMatchesData` is true and the full-engine e2e runs.
- poe.ninja import is still blocked (`NINJA_IMPORT_BLOCKED`, `proxy.ts:31`).
- Phase A notes: A5 keys the disabled "Coming after launch" CTA on a new `placeholder` flag (only the Duelist/Shadow slot), not on `risk10 === "unknown"`, which also covers three real builds. A7 also covers bare `<select>`/`<textarea>` (the /builds filters). A8's shipped list is `apps/web/scripts/data-files.json`; `test/swDataFiles.test.ts` keeps `sw.js` equal to it. A10 uses the `text-wrap-style` longhand so `truncate` still works.
- Phase D notes: D1 lazy panels take an `anchors` list so deep links still open them; /checklist HTML went 411→355 KB, not the 150 KB target, because most of the rest is step data in the RSC payload. D3 keeps 11px (`--fs-11` is now 0.6875rem); the 11→12px bump is the owner's call (PX8). D5 puts the Atlas legend and search in a row above the canvas (`.atlas-tools`, then `.atlas-view`) inside `#atlas-map`.
- Phase E notes: every sitemap route shares one `lastModified`, the newer of the newest What's new entry and `version.json` `extractedAt` (`siteLastModified`, `src/lib/structuredData.ts`); no page has its own edit date. Per-site id shapes live in core `BUILD_SITE_IDS` and the Worker's `POB_LINK_IDS`; a web test keeps them equal. Media and container queries use range syntax, `(width >= N)` / `(width < N)` with N the first pixel of the larger set (DESIGN.md, Layout); pixel-identical at whole widths, except the Home thread row's 4-across step now starts at 981px instead of overlapping the mobile set at 980px. Ninja dead code (poe.ninja URL import via `NinjaClient` and the ladder fetch, both unreachable while `NINJA_IMPORT_BLOCKED`): removing it would save 7.6 KB raw / 2.4 KB gzip of /character's initial JS (873.7→866.1 KB, 283.5→281.1 KB gzip), 0 on Home. Kept, since the flag is meant to flip back when poe.ninja access returns.
- Phase F1–F5 notes: the paste-import and game-data rows on Home/What's new follow `version.json` (`gameDataState` in `src/data/dataStatus.ts`: ready when `treeVersion` is on the live patch's major.minor), so a data update moves them with no edit. `src/lib/routes.ts` is the one route list (sitemap, client beacon); the Worker's `ERR_ROUTES` is a copy held equal by `errBeacon.test`. Offline, an unsaved page gets `public/offline/index.html` at its own address with links to the saved pages (`sw.js` fills them in); `csp-hashes.mjs` gives a scriptless page `script-src 'none'`. CI's `build-web` job builds once and the e2e shards download `web-out`.
- Phase F10/F12 notes: F10 hides the poe.ninja URL tab with `URL_TAB_SHOWN = !NINJA_IMPORT_BLOCKED` (ImportBar); with one method there is no tab row. Flipping `NINJA_IMPORT_BLOCKED` in `lib/proxy.ts` brings the tab, its recents chips and the e2e URL-tab specs back (they skip on `URL_TAB_SHOWN` from `e2e/fixtures.ts`). F12 merges the two paste boxes into one (`PoB code, build link or character JSON`, button `Analyse code`) with the config toggle under it; `pasteBox()` maps poe.ninja config to `box: 'ninja'` (the old poe.ninja box) and own/no config to `box: 'pob'` with that toggle, so the old "PoB2 code under poe.ninja config" combination is gone.
- Phase F6–F8 notes: `npm run js-budget -w @poe2/web` checks each page's first-load JS (gzip, each `_next` chunk once) against `apps/web/js-budget.json` (2026-12-17 size + 5%; /character 283.9 KB of 298 KB) in CI's `build-web` job; `-- --update` after a build accepts intended growth. No Lighthouse (owner). `a11y.spec` now runs WCAG 2.0/2.1/2.2 A/AA tags plus the 404, the open search dialog and the phone More sheet and Menu panel; `target-size` runs on every page minus the hit-area step toggles. The new scans found two issues, both fixed: the header Search button's `aria-label` didn't hold its visible "Ctrl K" (now named by its word, visually hidden below 1100px, shortcut in `aria-keyshortcuts`), and the Menu panel's scrolling What changed list wasn't keyboard-reachable (`tabIndex=0`). Dependabot (`.github/dependabot.yml`) sends one grouped npm + Actions PR on Mondays.
- Dropped audit items: retuning the damage colours, CSP unification, the pob-link rate limit/cache (it already exists), the /builds redirect.

## Done
- Gilded Atlas v2 redesign, PR 1–6 merged (#56–#61). Plan: `docs/plans/gilded-atlas-v2.md`. The per-PR implementation notes are in git history (STATE.md before this commit) and in `apps/web/DESIGN.md` / `TASTE.md`.
- Since then: Conquerors of Wraeclast league (#62), campaign 1.0 rewards/routes/bench (#63, #64, #66, #67), 1.0 primer and Duelist/Shadow on /start (#65), endgame 1.0 atlas points (#68), and the poe2-ui Claude plugin (#69).
- PoB 1.0 upgrade: Batch 1 done (#50). For Batch 2 part 2 onward, see `docs/plans/pob-1-0-upgrade-handoff.md` (Phase C1 above).

## Design system

Sources of truth:
- Design system: https://claude.ai/artifact/Br4dRWWZjVDKYkiK7TUJdz (version 1797398759-2c1e). Read `project/README.md`, `project/tokens.css` and the "Gilded Atlas v2" block at the end of `project/components/bundle.css`, plus `project/components/<Name>/README.md`.
- Mockups: https://claude.ai/artifact/1mCi7onUfzbPGPEyABj4SW (`project/Main.dc.html` = Home 1440×1180, `project/Character.dc.html` = Overview 1440×1560).
- Icon asset ids (DS artifact): defence 961d7b61…, gear 68e3fd5f…, damage ff04c53e…, physical 3409d6c5…, elemental a1beee9b…, chaos acd9dc9d…, avoid 578ccb32…, absorb 5a228e3e…, breaks 6b4b02af…, holding-up 8bfd254c…, gaps 3870643c…, share d14ddffd…, search e3138111…, map fa8b70a0…, cog 1cbead21…, atlas a73d9a60…, coins a53b58f4…; starmap.svg 76c8fca7…; mockup JPEGs a9d9b5f9…, 3fefd4b5…, 9c9fde61…

Decisions (owner, 2026-12-16):
1. Shared re-skin (Panel, Button, Tag, headings, inputs, radius) is site-wide.
2. The live constellation sky and astrolabe stay on every page; starmap.svg is added only in the Home hero and CharBanner.
3. Home matches the mockup but keeps LastCharacterCard and DataStatusList.
4. Character data: change only what's available. No new core fields, and nothing currently on the Overview is removed. A mockup slot with no data is left out.

## Resume prompt

> The web audit plan (docs/plans/web-audit-2026-12.md) is done through Phase E. Phase F is planned and waits for the owner to pick items. The Phase E "Ideas" line needs a spec from the owner before any work.
