# STATE

## Current work: Gilded Atlas v2 redesign (Home + Character › Overview)

Status (2026-12-16): **PR 1–5 (#56–#60) merged to main. PR 6 (Character › Overview) on `claude/brave-meitner-lqvpln`.** That is the last PR of the plan.

PR 6 notes:
- The banner is over every character tab now, not only Overview: `CharacterTabs` takes `frame` and `CharacterResults` puts the tablist (`.subtabs ct-bar`, still `role=tablist` "Character sections") inside `CharacterBanner` (Showcase.tsx, on v2 `CharBanner`). The strip is no longer sticky (the mockup puts it in the banner).
- Banner: h1 `.vp-who` = name, then `.cb-rest` "Class · Level n" on its own line (an sr-only ", " between them); meta `.bc-source` (league or "From a Path of Building code", data age). `data-verdict-plate`, `data-showcase` and `data-testid="char-banner"` sit on it, so the e2e waits on `[data-verdict-plate] .vp-who` hold. Actions: Copy link, Share card, "Load another" (sr-only " character": the e2e `getByText('Load another character')` clicks it).
- Import box (character/page.tsx): with a character shown its `<details id="import-box">` is `hidden` until the banner button opens it; its summary stays in the DOM, empty and hidden, so the browser adds no "Details" row. The sr-only "Character Analysis" h1 goes away while the banner's h1 is shown.
- Overview (`.v2.ov2`): VerdictLine (`#verdict-title`), GradeCards (`data-seal` on each card, `data-seal-letter` in the eyebrow, core's `sealNotes` as the first meta line), then `.ov2-cols`: Resistances & Cap, Max Effective Hit Taken (HitChain Evade → Breaks at), Damage Split (only when the code carries a split; the reference code doesn't), Health checks (the Constellation, moved off the plate) | Next steps (StepList, `rowProps` passes `data-step-area`; Details + Find on trade under the text; cost Badge `data-cost` "Cost: Gear"), Holding up / Gaps (HoldingUp.tsx, `data-holding-up`/`data-gaps`), Why these grades (`#assessment`, now without holding up/gaps).
- Left out (no data): defence trio, per-slot gear verdicts, "Absorb", step reason/payoff badges. EHP is meta only. The gear headline is the biggest over-cap waste; with none it is core's "n of m items graded".
- `defenceAxis`/`useDamageAxis`/health checks moved up to CharacterResults (the share card in the banner needs them on every tab).
- CSS: `styles/overview-v2.css` (new); buildcard.css pruned to what the Defence tab's headline and the verdict type use; character-tabs.css lost the sticky bar.
- e2e: grades.spec (holding up/gaps outside `#assessment`; the stamp test is now the meter grow test), character.spec B1 (defence card above the fold), interactions.spec (`Martial Artist · Level`). Badge and StepCard pass attributes through.

PR 5 notes:
- `app/page.tsx` is `.home-v2.v2`: HomeHero (`data-draw-in`, lede from `patchStory().heroPatch`, primary "Analyse my character", quiet "Start the checklist"; line 1 wraps a `.text-gradient-gold` span so the foil sweep stays), `HomeProgress` (ProgressStrip, `data-testid="home-next"`, "Next: <step>" linked to `/checklist#<id>`, done/total), ThreadRail with four ModuleCards (map /checklist, cog /character, atlas /atlas, coins /dashboard), then LastCharacterCard, DataStatusList, CompactAlerts.
- No ProgressStrip badge: `patchStory` has no "1.0 list ready" signal, so it is left out (decision 4).
- Removed: StageNextStep, HeroCollapse, HeroRing, ProgressSummary, the hero counts/patch pill/date, `guideCounts`/`dataUpdated`, NextStepCard's `lead` variant and its step bar. Home no longer has a Mark done button: ticking happens on /checklist (sky, pages and home specs now tick there).
- ModuleCard passes anchor attributes through (`data-pulse` keeps the tool-card pulse; home.css widens its glow over the bundle's empty `::after`) and takes `vt` for the title's view-transition name. `ToolStatus` renders the card's count (`data-tool-status` kept).
- home.css: page stack, phone sizes (hero 32px top padding, short motto rules, one module column and no rail under 560px, wrapping strip), PXB-2 `.home-last` reservation, readiness list. Compact mode targets `.home-v2`; surfaces' clear-card lift too. The v1 `.hero-motto`/`.hero-rule` rules are gone; the v2 motto moved into the components layer.
- Hero draw-in (polish.css): h1, motto, lede and actions rise in turn; no divider pop/draw any more.
- e2e: home.spec rewritten; motion (draw-in selectors, atlas card is nth(2)), launch-hygiene (patch in the nav badge), features (compact keeps `home-next`), pages and sky (tick on /checklist).

PR 4 notes (for PR 5+):
- `layout/NavBar.tsx` renders `TopNav` (`label="Primary"`, so the e2e `navigation 'Primary'` locator still holds). TopNav changed: the root is one `<nav class="topnav v2">` (no nested header/nav: `header.site-header` already wraps it, and `<header>` can't nest), links sit in `div.topnav-links`; new props `menu` (Endgame disclosure, inside the links row), `status` (OfflineChip, after search), `dense` (farming players' 8 inline links from 1100px: logo alone, search as its icon), `label`; `TopNavItem` exported; link `icon` shows only in compact mode (label then names the link through `aria-label`). Brand link has `aria-label="PoE2 Endgame Companion"`; the wordmark carries `.text-gradient-gold` so the foil hover sweep stays.
- NavMenu is the account button (`.topnav-account`, cog icon, `aria-label="Menu"`, the old patch text in `title`), wrapper still `[data-patch-badge]` (specs click it). The patch Badge is `Patch {CURRENT_PATCH}` ("Patch" hidden under 640px).
- Breakpoint 720 → 980 for the tab bar, More sheet, `#fx-root` bottom padding, `scroll-padding-bottom` and the update toast. Other 720px rules (atlas sheet, quick picks, inputs, companion) are page layouts and were left alone.
- Widths: 981–1239px the bar tightens (gap 12, link padding 10, no kbd); <1100px search is an icon and the badge drops "Patch"; ≤980px brand pushes right group over, divider dropped; <480px logo only. The companion figure under 360px centres in the logo–badge gap (companion.css), its bubble shifted back to stay on screen.
- `.site-nav` is gone: its globals.css rules (surface fill, gold gradient rule, 720px label hide) removed, and the 360px squeeze is ported to compact mode in v2.css (34px items, no gap: compact keeps links in the bar, and without it 280px scrolled sideways by 83px); the sky-dim selector now lists `.topnav` (so the dim toggle still applies to the bar; with the dim off it's the DS `page` fill). `Companion.tsx` measures `.topnav`.
- Logo: Next's `src/app/icon.svg` (the gold diamond, favicon convention) overwrites `public/icon.svg` (the DS hexagon) in the export. Coordinator decision: favicon untouched; the hexagon is copied (not moved: the manifest, SW, headers and tests use `/icon.svg`) to `public/images/logo.svg`, byte-identical to `public/icon.svg` (sha256 922bc7e2…). The DS asset store copy (afd11c5c…) draws the same paths, re-serialized with explicit closing tags (sha256 a18a1936…). TopNav's brand `<img>` points at `${BASE_PATH}/images/logo.svg`.
- e2e: `nav.spec` (search is hidden ≤980px, Menu + badge asserted, new 800px tablet test with 44px tabs, desktop asserts aria-current and Search), `motion.spec` brand locator `nav.topnav a`.

PR 3 notes (for PR 4+):
- Components in `apps/web/src/components/v2/` (barrel `index.ts`), CSS in `src/styles/v2.css` (imported last in globals.css), tests in `apps/web/test/v2/components.test.tsx` (vitest now includes `*.test.tsx`). Nothing is mounted yet.
- Put v2 components inside a `.v2` container: it sets Inter and tabular figures, and the `.caps`, `.muted` and `.dim` helpers (the GradeCard eyebrow's small caps) only work under it.
- v2.css is the bundle's v2 block after "Overrides", copied verbatim and wrapped in `@layer components` (utilities beside a v2 class win). The unlayered global `h1–h4` rule still sets font-family and weight on v2 headings, with the same values (Garamond 700).
- `.home-hero .hero-motto` is unlayered at the end of v2.css because the v1 `.hero-motto` (globals.css, unlayered) uses the same class. When PR 5 removes the v1 hero, its `.hero-motto` / `.hero-rule` rules can go too.
- Site additions in v2.css: `.home-hero-sky`, the star-map layer inside HomeHero (z-index -1, with `isolation: isolate` on the hero); `.subtabs [role="tab"]` with `aria-selected`, using the `.subtabs a` values so CharBanner can host the existing tablist (`tabs` is rendered as given: pass an element with `className="subtabs"`); grow-on-first-view (`v2-grow`) for `.meter-fill` and `.split-bar`, off under reduced motion.
- APIs that go beyond the plan's props, so slots can be left out (decision 4):
  - GradeCard: `chart` (for example a SplitBar between the headline and the meta), `footRule={false}` (the lone Gear badge with no rule), and `GradeTrio` for three mini meters.
  - SplitBar: `legend={false}` gives the compact "54% Lightning / 35% Cold" meta line instead of the dotted legend, so percentages always show. Zero shares are dropped.
  - HitChain: the last step is accented unless a step sets `accent`.
  - V2Card: `aside` sits outside the `<h2>`.
  - TopNav: slots `search`, `patch` (solid Badge) and `account` (for NavMenu).
  - CharBanner: `avatar` defaults to `defence`.
  - ThreadRail: wraps the ModuleCards and draws one node per card. Columns come from CSS `--cols` (4, or 2 at ≤980px), so it's built for four cards.
- React 19's static render adds `<link rel="preload" as="image">` for `<img>` icons; tests use `toContain` rather than anchoring at `^`.
- Verification: the 12 screenshots (6 routes at 390/1440, reduced motion, sky hidden) are pixel-identical to main. No v2-only class appears on any current page.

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
2. ✅ (merged #57) Shared re-skin site-wide: remove `border-radius: 0 !important` (globals.css); port the bundle "Overrides" block; `--data-fill: var(--card)`; Button `quiet`; rewrite `apps/web/DESIGN.md` + `TASTE.md`; fix `e2e/motion.spec.ts` square-corner assertion.
3. ✅ (merged #58) v2 components in `apps/web/src/components/v2/` + `src/styles/v2.css` + `renderToStaticMarkup` unit tests.
4. ✅ (merged #59) TopNav + phone tab bar (breakpoint 720 → 980px; keep today's tab items).
5. ✅ (merged #60) Home: HomeHero, ProgressStrip, ThreadRail + ModuleCards; keep LastCharacterCard, DataStatusList, CompactAlerts.
6. 🚧 (branch `claude/brave-meitner-lqvpln`) Character › Overview: CharBanner + sub-tabs, 3 GradeCards, Resistances & Cap, Max Effective Hit Taken, Damage Split, StepList, Holding up / Gaps callouts. Keep the e2e hooks (`data-verdict-plate`, `data-seal`, `data-next-steps`, …).

Full plan: `docs/plans/gilded-atlas-v2.md`.

Applied defaults: the banner avatar is the `defence` icon (hidden under 560px); the verdict is a line under the banner.

## Resume prompt

> Continue the Gilded Atlas v2 redesign per STATE.md. PR 1–5 are merged. PR 6 (Character › Overview) is on `claude/brave-meitner-lqvpln`: get CI fully green (e2e included; read apps/web/AGENTS.md first), then the plan is done.
