# STATE

## Current work: Gilded Atlas v2 redesign (Home + Character › Overview)

Status (2026-12-16): **PR 1 merged to main (8e52f74). PR 2 (shared re-skin) in progress on `claude/v2-2-reskin`** (draft PR; see below). PR 3–6 not started; don't create their branches yet.

PR 2 notes (for PR 3+):
- Global `border-radius: 0 !important` removed. The bundle's v2 "Overrides" block is ported at the end of `globals.css` ("Gilded Atlas v2 overrides"): headings/focus unlayered, class rules in `@layer components` after the originals (utilities still win). One deviation: the focus ring keeps `var(--focus-offset, 2px)` so clipped controls can still draw it inside.
- `--data-fill: var(--card)`; `Button` has `variant="quiet"` (`.btn-quiet`); `[data-pulse]::after` gets `border-radius: inherit` so the tool-card glow follows the rounded card.
- `apps/web/DESIGN.md` and `TASTE.md` rewritten for v2 (sky kept; v1 pieces still in code are listed as "Still v1 until their PR").
- `e2e/motion.spec.ts`: tool cards now expect `--radius-lg` (10px).
- Review screenshots (38: 12 routes + 7 imported character tabs × 390/1440) were committed in f4325d1 (`docs/design/v2/pr2-screens/`) for the PR body, whose links are pinned to that sha; removed again before merge.
- Not re-skinned on purpose (later PRs): nav/tab bar (PR 4), Home hero (PR 5), verdict plate/seals/stat tiles/step rows (PR 6); page-specific uppercase headings with their own classes (e.g. farm "Quick picks").

PR 1 notes:
- `font-display` is now Cinzel (`--font-cinzel` via `localFont`, `preload: false` until something uses it); the old Garamond class is `.font-heading` (globals.css components layer + 9 TSX files). The two theme keys sit in an `@theme inline reference` block, since a plain `@theme` key named like its tokens.css var emits a self-referencing `--font-*: var(--font-*)` into the theme layer.
- Tailwind `rounded-*` steps now map to the DS radius vars (xs/sm 4, md 6, lg 10, xl+ 14); still inert under the `border-radius: 0 !important` rule that PR 2 removes.
- v2 tokens appended at the end of the tokens.css `:root` block. `--data-fill` unchanged (PR 2).
- Assets: `public/icons/v2/*.svg` (17, named from each SVG's `<title>`), `public/images/starmap.svg`, `docs/design/v2/{home,character-overview,icon-sheet}-v2.jpg` (a9d9…, 3fefd4…, 9c9fde… respectively). No `Icon` component yet (PR 3).
- Screenshot check: 9 routes × 390/1440, reduced motion, sky canvas hidden; pixel-identical before/after.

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

1. ✅ (merged #56) Foundation, no visual change (branch `claude/v2-1-foundation`): tokens added to `apps/web/src/app/tokens.css`; `@theme` radius scale + `font-display` → Cinzel (rename the 12 `font-display` uses to `font-heading`); Cinzel woff2 + OFL + `layout.tsx` localFont; 17 icons in `public/icons/v2/`; `public/images/starmap.svg`; mockup JPEGs in `docs/design/v2/`.
2. 🚧 (branch `claude/v2-2-reskin`) Shared re-skin site-wide: remove `border-radius: 0 !important` (globals.css); port the bundle "Overrides" block; `--data-fill: var(--card)`; Button `quiet`; rewrite `apps/web/DESIGN.md` + `TASTE.md`; fix `e2e/motion.spec.ts` square-corner assertion.
3. v2 components in `apps/web/src/components/v2/` + `src/styles/v2.css` + `renderToStaticMarkup` unit tests.
4. TopNav + phone tab bar (breakpoint 720 → 980px; keep today's tab items).
5. Home: HomeHero, ProgressStrip, ThreadRail + ModuleCards; keep LastCharacterCard, DataStatusList, CompactAlerts.
6. Character › Overview: CharBanner + sub-tabs, 3 GradeCards, Resistances & Cap, Max Effective Hit Taken, Damage Split, StepList, Holding up / Gaps callouts. Keep the e2e hooks (`data-verdict-plate`, `data-seal`, `data-next-steps`, …).

Full plan: `docs/plans/gilded-atlas-v2.md`.

Open: permission for branches `claude/v2-3-*` … `claude/v2-6-character`; defaults for the tab bar items, banner avatar icon, account slot and verdict placement are in the plan.

## Resume prompt

> Continue the Gilded Atlas v2 redesign per STATE.md. PR 1 is merged (8e52f74). PR 2 (shared re-skin) is on `claude/v2-2-reskin` with a draft PR: get CI fully green (e2e included; read apps/web/AGENTS.md first), mark the PR ready (screenshots already removed); message the Gilded Atlas v2 coordinator session (session_019gtuk71nuuzud2UCobwsHf), which does the squash-merge, with the PR URL and head sha. Don't start PR 3–6 branches without the owner's OK.
