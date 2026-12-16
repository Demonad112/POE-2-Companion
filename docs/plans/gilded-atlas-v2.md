# Gilded Atlas v2: Home + Character › Overview

## Context

The owner's design system (artifact `Br4dRWWZjVDKYkiK7TUJdz`, version 1797398759-2c1e) moves the site from "square, uppercase, mono figures" to **Gilded Atlas v2**. That means rounded-by-rank cards, warm `line-gold` edges, a Cinzel wordmark and hero, title-case Garamond headings, Inter tabular figures and duotone icons. The page mockups (`1mCi7onUfzbPGPEyABj4SW`: `Main.dc.html` = Home, 1440×1180; `Character.dc.html` = Overview, 1440×1560) are the layout target. The reference CSS is the "Gilded Atlas v2" block at the end of `project/components/bundle.css`. I read every file the brief names: README, tokens.css, the full v2 CSS block, all 14 component READMEs, the Icons preview (asset-id → icon-name map), Images/Mockups READMEs and both artboards.

**Decisions already made (from your answers):**
1. Shared re-skin is **site-wide**: Panel, Button, Tag, headings and inputs on every page.
2. **Keep the live constellation sky and astrolabe on every page.** `starmap.svg` goes on top of them only in the Home hero and the CharBanner.
3. **Home** matches the mockup but keeps the last-character card and the readiness list.
4. **Character data: change only what's available.** No new core fields, and nothing currently on the Overview is removed. A mockup slot with no data behind it is left out, not faked.

**Conflict to note:** `apps/web/DESIGN.md` and `TASTE.md` describe the v1 rules (square everywhere, mono figures, uppercase headings, grade seals, no eyebrows or middle dots). v2 contradicts most of that. Both docs get rewritten in PR 2 so future sessions don't revert the work. The owner's commitments that survive (the sky, one gold, the wraith, per-type damage splits, side-by-side defence on desktop) are kept.

## Inventory: existing → v2

| Existing | v2 | Action |
|---|---|---|
| `.card` + `ui.tsx` `Panel` | Panel (radius-lg, line-gold, card-hi→card, card-v2) | Re-skin (CSS override + heading → `section-title`, no uppercase) |
| `shared/controls.tsx` `Button`, `.btn*` (controls.css) | Button primary/secondary/quiet/ghost/danger | Re-skin; add `quiet` variant |
| `ui.tsx` `Tag`, `shared/Tag.tsx`, `.chip` | Tag renders like Badge | Re-skin (Inter 13px, sentence case, radius-sm) |
| — | `Badge` | New |
| h1–h4 global uppercase + 0.04em (globals.css) | Title case, no tracking | Override site-wide; `h1.hero-title` stays uppercase |
| `.eyebrow` | Inter 13px ink-mute | Re-skin |
| `layout/NavBar.tsx` + `nav.css` | `TopNav` | Rebuild the markup and keep the behaviour (EndgameMenu, search dialog, NavMenu, OfflineChip, view transitions) |
| `layout/MobileTabBar.tsx` | Phone tab bar | Restyle; breakpoint 720 → 980px (README: one breakpoint) |
| `components/icons/index.tsx`, inline SVGs | `Icon` (17 duotone SVGs via `<img>`) | New. Old inline icons stay where v2 doesn't cover them |
| Home hero (`app/page.tsx`, `home.css`, `HeroRing`) | `HomeHero` | Rebuild |
| `start/StageNextStep` (Up next) | `ProgressStrip` | Replace on Home (same `stepSummaries()` data) |
| `.thread-row` tool cards + `ToolStatus` | `ThreadRail` + `ModuleCard` | Rebuild; counts from `ToolStatus` logic |
| Character `PageHeader` / import `<details>` + `CharacterTabs` tab strip | `CharBanner` + sub-tabs | Rebuild; tabs keep their WAI-ARIA tab semantics and hash routing (`useCharacterTab`) |
| `Showcase` grade seals + tiles | 3 × `GradeCard` + `Medallion` | Rebuild from the same axes |
| `Showcase` resistance bars | `Meter` list in "Resistances & Cap" | Rebuild |
| Largest-hit tile, max hits | "Max Effective Hit Taken": `HitChain` + `Meter` | New card from `defense` |
| DPS tile, skill split | `SplitBar` (grade card + "<Skill> Damage Split" card) | New |
| `NextSteps.tsx` rows | `StepCard` list | Rebuild; keep Details, Find on trade, cost chip, "Show all (n)" |
| `BuildScore` Holding up / Gaps | `Callout` good/warn | Move these two into callouts. The rest of BuildScore (rubric, keystones, cross-validated) stays as the "Why these grades" panel |
| `bars.css` engraved bars | Meter (v2 screens only) | Engraved bars stay on the other tabs |

Kept as-is on the Overview, re-skinned only: verdict sentence, FreshnessLine, ChangedSincePanel, CopyLink, ShareCard, Constellation chart, OneZeroNotice, CouldntCheck, findings list, EasyWins.

## Tokens (PR 1, no visual change)

- `apps/web/src/app/tokens.css`: add only the tokens the repo doesn't have, copied verbatim from the DS `tokens.css`. That covers `card`, `card-hi`, `line-gold`, `highlight`, `accent-edge`, `good-ink/soft/line`, `warn-ink/soft/line`, `dmg-chaos-ink`, `glow-gold`, `medallion-glow`, `card-v2`, `card-shadow`, `card-pad-v2`, `medallion`, `radius-sm/radius/radius-lg/radius-xl/radius-pill`, the `--text-*` font shorthands and `--font-display` (Cinzel stack). Existing values already match the DS. I diffed them: page, surface, ink and the rest are identical.
- `--data-fill` moves to `var(--card)` in PR 2, not PR 1: it changes every data panel.
- `globals.css` `@theme inline` changes:
  - **Radius:** replace the 0-valued `--radius-*` steps with the DS scale (sm 4, lg 10, xl 14, plus `--radius` 6 and `--radius-pill`), so Tailwind `rounded-*` matches the DS. No TSX uses `rounded-*` today (grep: 0 hits), so this is inert until PR 2.
  - **Font collision:** `--font-display` currently maps the `font-display` utility to Garamond. It is used in 12 places (NavBar, PageHeader, LastCharacterCard, BossCard, …). Add a `--font-heading` theme key, change those 12 to `font-heading`, then point `font-display` at Cinzel.

**Removing `border-radius: 0 !important`** (globals.css:634) happens in PR 2. On its own it changes almost nothing: there are no `rounded-*` utilities, and the only non-zero CSS radius is `constellation.css` star dots (50%), which become the circles they were written as. The visible change comes from the v2 overrides of `.card`, `.btn`, `.chip`, inputs and headings, which hit **every route**: Home, Start, Campaign, Builds, Character (all 7 tabs), Checklist, Atlas, Farm/Dashboard, Trade, Methodology, What's new, 404, plus the footer, More sheet, search dialog and command palette. Square-by-design ornaments (diamonds, range bead, thread nodes, engraved troughs) have no radius, so they stay square.

## Fonts and assets (PR 1)

- **Cinzel:** download `project/fonts/cinzel-latin-wght.woff2` (25 KB, wght 400–900) to `apps/web/src/app/fonts/` and add `OFL-Cinzel.txt` and a row in `fonts/README.md`. In `layout.tsx`, add a `localFont` with `variable: '--font-cinzel'`, weights 500/600/700/800 and `display: 'swap'`, and put it on `<html>`. Used only by the hero, wordmark and motto. CSP `font-src 'self'` already covers it.
- **Icons:** the 17 SVGs go to `apps/web/public/icons/v2/<name>.svg`. Names come from the Icons preview map (defence, gear, damage, physical, elemental, chaos, avoid, absorb, breaks, holding-up, gaps, share, search, map, cog, atlas, coins). Add a typed `Icon` component (`src/components/v2/Icon.tsx`: `name`, `size` 16/20/28/32, `alt` default `""`) that builds `${BASE_PATH}/icons/v2/${name}.svg`, the same pattern as `NinjaHandoffHelp`'s userscript URL, so the GitHub Pages basePath works.
- **Starmap:** `public/images/starmap.svg` (asset `76c8fca7…`, 40 KB). HomeHero and CharBanner set it as an inline `backgroundImage` with `BASE_PATH`.
- **Logo:** `src/app/icon.svg` (the favicon route) shadows `public/icon.svg` in the export, so TopNav uses a byte-identical copy at `public/images/logo.svg` (PR 4; the favicon is unchanged).
- **Reference images:** `home-v2.jpg`, `character-overview-v2.jpg` and `icon-sheet-v2.jpg` (Mockups group) go to `docs/design/v2/` for screenshot comparison. They are not served.
- **Service worker:** no change (`INSTALL_FILES` doesn't list images).

## Components (PR 3): `apps/web/src/components/v2/`, CSS in `src/styles/v2.css`

CSS is ported verbatim from the bundle's v2 block (values unchanged, including its few raw hexes). It is imported by globals.css, after the shared overrides. Props follow each README:

- `Badge({ tone?: 'gold'|'good'|'warn'|'solid', children })`
- `Icon` (above)
- `Medallion({ icon: 'defence'|'gear'|'damage' })`
- `GradeCard({ icon, category, grade, headline, meta?: ReactNode[], foot?: ReactNode })`: eyebrow "<caps>Defence</caps> · Grade A (84%)"
- `Meter({ label, value, cap?, capNote?, percent, tone, icon?, short?: {needs} })` + `MeterList`. A short row swaps its value for a warn Badge "53 / 75 · needs 22% to cap"
- `SplitBar({ parts: {type, percent}[], total?: string, legend?: boolean })`: sorts largest first, always renders the legend with percentages
- `HitChain({ steps: {icon, text, accent?}[] })`: renders 1–3 steps
- `StepCard` / `StepList({ steps: {title, desc?, badges?, action?}[] })`: `data-current` on row 1, max 3
- `Callout({ tone: 'good'|'warn', title, children })` + `CalloutList`
- `V2Card({ title, aside?, children })`: the `.v2-card` + `.v2-card-title` row
- `HomeHero({ lede, primary, secondary })`
- `ProgressStrip({ label, done, total, badge? })`
- `ThreadRail` + `ModuleCard({ icon, title, desc, count, href })`: whole card is the link, "Launch module →" label
- `TopNav`, `CharBanner({ name, meta, actions, tabs })`

Fills grow once on first view using the existing `useFirstView` hook. Unit tests live in `apps/web/test/v2/*.test.tsx` and use `react-dom/server` `renderToStaticMarkup` (no new deps). They cover split ordering and legend, the meter short-of-cap badge, the step `data-current`, icon `alt`/basePath and HitChain with 2 steps.

## Data wiring and gaps (Character › Overview, PR 6)

All values come from what `CharacterResults` already computes (`defenceAxis`, `useGearReview`, `useDamageAxis`, `nextSteps`, `a.defense`, `a.dps.primary`, `a.assessment`). The web app gets no new analysis logic.

| Mockup slot | Source | Status |
|---|---|---|
| Defence "Grade A (84%)" | `defAxis.letter`, `defAxis.score` (or range) | ✓ |
| "5,182 Max Phys Hit" | `defense.lowestMaximumHit` + `lowestMaximumHitType` | ✓ |
| "EHP 42,850 · Armour 14,210" | `effectiveHealthPool`, `armour` (plus Life/ES from the old tiles, which already show) | ✓ (EHP only as meta, never the lead) |
| Defence trio (Physical 84% / Elemental 78% / Chaos 52%) | none in core | **Left out**: the card has no footer |
| Gear "Grade B (7/9)" | `review.axis.grade`, `graded`/`total` | ✓ |
| "43% Wasted Lightning Res" | `review.overCap` | ✓ |
| "Body armour: swap for chaos res" | `review.swaps[0].plain` | ✓ |
| "Helmet: Best in slot · Weapon: Optimized…" | none | **Left out** |
| "Optimized: 7 / 9 slots" badge | graded/total | ✓ worded "Graded: 7 / 9 slots" (core has no "optimized") |
| Damage grade, skill + DPS | `damage.letter`, `headlineDps(primary)` | ✓ |
| Split + legend | `primary.damageSplit` | ✓ |
| Crit chance / multi / attack speed | `critChance`, `critMultiplier`, `rate` | ✓ (each shown only when non-null) |
| Resistances current / cap, short badge | `defense.resistances` (`value`, `max`, `underCap`) | ✓ |
| HitChain "Avoid 44%" | `defense.evadeChance` | ✓ when reported, otherwise the step is dropped |
| "Absorb 4,321" | none defined | **Left out** (the chain shows Avoid → Breaks at) |
| "Breaks at 5,182" | `lowestMaximumHit` | ✓ |
| Physical / chaos max hit meters | `defense.maxHits` (`value`, `ratioToHighest`) | ✓ |
| Step title | `NextStep.text` | ✓ |
| Step reason line, payoff badge "+88% chaos EHP", "Cost: a few exalts" | none | **Left out**. The existing cost chip (Free/Passive/Gear/Currency) becomes a Badge |
| Holding up / Gaps | `assessment.strengths` / `weaknesses` (moved from BuildScore) | ✓ |
| Banner class icon | no class icons in the set | Avatar shows the `defence` icon? → see Q3 |

## Home wiring (PR 5)

- **HomeHero:** lede from `patchStory(LIVE_PATCH, CURRENT_PATCH).heroPatch`, never a typed "0.5.5". Primary "Analyse my character" → `/character`; quiet "Start the checklist" → `/checklist`. The motto stays "Stay sane exile" in `accent`. That replaces the ember red per v2; ember stays a token for now.
- **ProgressStrip:** "Next: <first unfinished step>" plus done/total from `stepSummaries()`/`progressTotals()`. The badge shows only when `patchStory` says the 1.0 list is ready.
- **Modules:** order is Campaign & Checklist (`map`, /checklist), Character Analysis (`cog`, /character), Atlas Tree Planner (`atlas`, /atlas), Farming Dashboard (`coins`, /dashboard). Counts come from `ToolStatus`'s existing logic, refactored to return text. Descriptions use today's purpose copy trimmed to ≤60 chars. The mockup's "Acts 1–6 … trial tracking" is not written here unless the feature exists.
- **Kept below the grid as v2 cards:** `LastCharacterCard`, `DataStatusList`. `CompactAlerts` stays (it renders only in compact mode).
- **Removed from Home:** hero counts, patch chip (moves to the nav badge), diamond divider, data date line, `StagePicker` summary (it's on /start), `ProgressSummary` (the strip covers it), `HeroCollapse`/`HeroRing`.

## Copy (caddy voice, PoE 2 only)

- Sentence-case source text. Uppercase only via CSS on the hero, wordmark, motto and eyebrow caps.
- Every figure keeps its provenance (PoB calc / ≈ est.). The word "stale" is never used.
- Mockup lines not copied: "Level your Added Lightning support" (PoE 2 supports have no levels), "Flask uptime…" (PoE 1 utility flasks), "Cost: a few exalts" (no price estimate in core). No crafting bench, Awakened gems or spell suppression anywhere. All step and callout text is core's own.

## Responsive, a11y, motion

- **Breakpoint:** one breakpoint at 980px. Grade cards 3 → 1 column, the two columns → 1, modules 4 → 2 (1 under 560px so 280px fits), hero 76/52 → 44/30px, step action moves under its text, TopNav links and search hide, and the bottom tab bar shows at ≤980px (moved from 720). `scroll-padding-bottom` follows.
- **Accessibility:** 44px tap minimum everywhere. One focus ring (`:focus-visible` 2px accent, 2px offset). `aria-current="page"` on the nav. Sub-tabs keep `role=tab`/`aria-selected`. Decorative icons get `alt=""`. Medallion icons are decorative (the eyebrow names the category). Colour is never the only signal: badges carry words.
- **Reduced motion:** turns off bar growth, module hover transitions and the foil sweep (existing `motion.css` pattern).
- **Contrast:** checked with a small token-pair script against the README's claimed ratios (ink 15.5, ink-dim 7.9, ink-mute 6.0 on card; status inks ≥6.7 on soft fills) plus the existing axe run in `e2e/a11y.spec.ts`.

## PRs (small, in order)

Each phase is its own branch and draft PR, stacked on the previous one while unmerged (per AGENTS.md). PR 1 uses `claude/trusting-faraday-zj82qb`. The later branches need your OK (Q1).

1. **Foundation:** `STATE.md` (plan + resume prompt), `docs/plans/gilded-atlas-v2.md`, tokens, Tailwind theme radius/font mapping (12 `font-display` → `font-heading`), Cinzel, icons, starmap, reference JPEGs. *Verify:* `npm run check`, `npm run build -w @poe2/web`, and screenshots before and after identical at 390/1440.
2. **Shared re-skin (site-wide):** remove the radius rule; port the bundle "Overrides" block (headings, `.h3`, `.eyebrow`, `.card`, `[data-surface=data]`, `.btn*` incl. `.btn-quiet`, `.chip`, inputs, focus); `--data-fill: var(--card)`; `Button` `quiet` variant; rewrite DESIGN.md + TASTE.md for v2 (sky kept); update `e2e/motion.spec.ts` "square corners" → `radius-lg`. *Verify:* check + build; screenshot every route at 390/1440 for review; full e2e on CI.
3. **v2 components + `v2.css` + unit tests.** Not mounted yet. *Verify:* `npm run check` (new tests), build.
4. **TopNav + phone tab bar** (all pages): `NavBar.tsx` → TopNav markup, `nav.css`, `MobileTabBar` at 980px, patch Badge from `CURRENT_PATCH`. *Verify:* `e2e/nav.spec.ts`, `layout.spec.ts`, above-the-fold E1/B1 on mobile; screenshot vs the artboard nav at 1440.
5. **Home:** `app/page.tsx`, `home.css` trimmed, `ToolStatus` refactor; update `e2e/home.spec.ts` (E1/E2/polish) and `motion.spec.ts` hero assertions. *Verify:* 1440×1180 screenshot (DPR 2) side by side with `Main.dc.html` rendered locally from tokens.css + bundle.css; 390 and 280 phone; CI e2e.
6. **Character › Overview:** `CharacterResults` OverviewPanel, `Showcase.tsx` → banner + grade cards, `NextSteps.tsx` → StepList, `BuildScore.tsx` (callouts out), `CharacterTabs.tsx` → sub-tabs in the banner, import box behind "Load another", `buildcard.css`/`character-tabs.css`. Keep the hooks `data-verdict-plate`, `data-seal`, `data-next-steps`, `data-step-area`, `data-cost`, `data-trade`, `data-holding-up`, `data-gaps` and add `data-testid`s. Update `character.spec`, `grades.spec`, `cost-chips.spec` where markup changed. *Verify:* 1440×1560 vs `Character.dc.html`, 390 phone, imported reference profile; CI e2e green before merge.

Ends at draft PRs with green CI. No merges, force-pushes or deletions without asking.

## Risks

- **Site-wide visual churn in PR 2.** Every page shifts at once. Mitigated by screenshots of every route in the PR for your review.
- **E2E churn.** ~30 assertions anchor on `[data-verdict-plate] .vp-who` and seals. Mitigated by keeping those hooks on the new markup.
- **Sky behind rounded, warmer cards.** Untested in the mockups (which show a flat page). Cards are opaque, so legibility is safe, but the look may differ from the artboards.
- **Nav breakpoint 720 → 980px.** Tablets (721–980px) now get the bottom tab bar.
- **Font weight:** about +25 KB.

## Open questions (defaults in brackets, applied unless you say otherwise)

1. **Branches:** may I create `claude/v2-2-reskin` … `claude/v2-6-character` for the stacked PRs? [ask before pushing them]
2. **Phone tab bar items:** the README says Character, Farm, Atlas, Checklist. Today it's Start, Campaign, Builds, Character, More. [keep today's items; only the breakpoint and style change, since "don't remove anything"]
3. **Banner avatar:** the set has no class icons (the mockup reuses `physical`). [show the `defence` icon in the avatar ring; never draw a class glyph]
4. **Account button:** the site has no accounts. [the TopNav account slot hosts the existing `NavMenu` (settings) with `aria-label="Menu"`; search stays a button that opens the existing dialog, styled as the field]
5. **Verdict sentence:** kept, as a `title-sentence` line directly under the banner. [yes]
