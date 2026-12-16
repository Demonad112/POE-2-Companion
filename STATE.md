# STATE

## Current work: Gilded Atlas v2 redesign (Home + Character › Overview)

Status (2026-12-16): **plan approved, nothing implemented yet.** Branch `claude/trusting-faraday-zj82qb` is at `f7e5890`, with no changes besides this file.

Sources of truth:
- Design system: https://claude.ai/artifact/Br4dRWWZjVDKYkiK7TUJdz (version 1797398759-2c1e). Read `project/README.md`, `project/tokens.css` and the "Gilded Atlas v2" block at the end of `project/components/bundle.css`, plus `project/components/<Name>/README.md`.
- Mockups: https://claude.ai/artifact/1mCi7onUfzbPGPEyABj4SW (`project/Main.dc.html` = Home 1440×1180, `project/Character.dc.html` = Overview 1440×1560).
- Icon asset ids (DS artifact): defence 961d7b61…, gear 68e3fd5f…, damage ff04c53e…, physical 3409d6c5…, elemental a1beee9b…, chaos acd9dc9d…, avoid 578ccb32…, absorb 5a228e3e…, breaks 6b4b02af…, holding-up 8bfd254c…, gaps 3870643c…, share d14ddffd…, search e3138111…, map fa8b70a0…, cog 1cbead21…, atlas a73d9a60…, coins a53b58f4…; starmap.svg 76c8fca7…; mockup JPEGs a9d9b5f9…, 3fefd4b5…, 9c9fde61…

Decisions (owner, 2026-12-16):
1. Shared re-skin (Panel, Button, Tag, headings, inputs, radius) is site-wide.
2. The live constellation sky and astrolabe stay on every page; starmap.svg is added only in the Home hero and CharBanner.
3. Home matches the mockup but keeps LastCharacterCard and DataStatusList.
4. Character data: change only what's available. No new core fields, and nothing currently on the Overview is removed. A mockup slot with no data is left out.

## Plan (6 stacked draft PRs)

1. Foundation, no visual change: tokens added to `apps/web/src/app/tokens.css`; `@theme` radius scale + `font-display` → Cinzel (rename the 12 `font-display` uses to `font-heading`); Cinzel woff2 + OFL + `layout.tsx` localFont; 17 icons in `public/icons/v2/`; `public/images/starmap.svg`; mockup JPEGs in `docs/design/v2/`.
2. Shared re-skin site-wide: remove `border-radius: 0 !important` (globals.css); port the bundle "Overrides" block; `--data-fill: var(--card)`; Button `quiet`; rewrite `apps/web/DESIGN.md` + `TASTE.md`; fix `e2e/motion.spec.ts` square-corner assertion.
3. v2 components in `apps/web/src/components/v2/` + `src/styles/v2.css` + `renderToStaticMarkup` unit tests.
4. TopNav + phone tab bar (breakpoint 720 → 980px; keep today's tab items).
5. Home: HomeHero, ProgressStrip, ThreadRail + ModuleCards; keep LastCharacterCard, DataStatusList, CompactAlerts.
6. Character › Overview: CharBanner + sub-tabs, 3 GradeCards, Resistances & Cap, Max Effective Hit Taken, Damage Split, StepList, Holding up / Gaps callouts. Keep the e2e hooks (`data-verdict-plate`, `data-seal`, `data-next-steps`, …).

Full plan: `docs/plans/gilded-atlas-v2.md`.

Open: permission to push branches `claude/v2-2-reskin` … `claude/v2-6-character`; defaults for the tab bar items, banner avatar icon, account slot and verdict placement are in the plan.

## Resume prompt

> Continue the Gilded Atlas v2 redesign per STATE.md. Start PR 1 (foundation) on `claude/trusting-faraday-zj82qb`: fetch the Cinzel font, the 17 icons, starmap.svg and the 3 mockup JPEGs from the design-system artifact; add the tokens and theme mapping; run `npm run check` and `npm run build -w @poe2/web`; confirm screenshots are unchanged at 390/1440; open a draft PR. Ask before creating the PR 2–6 branches.
