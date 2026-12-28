---
name: PoE2 Endgame Companion
description: Path of Exile 2 character analysis and endgame guide. Gilded Atlas v2, rounded gold-edged cards under a live gold star-chart sky.
version: Gilded Atlas v2 (2026-12)
source: design system artifact Br4dRWWZjVDKYkiK7TUJdz (README, tokens.css, bundle.css "Gilded Atlas v2" block)
colors:
  page: "#08080a"
  surface: "#0d0d10"
  card: "#16171b"
  card-hi: "#1c1d22"
  raised: "#151519"
  sunken: "#09090b"
  overlay: "#1c1b21"
  line: "#27262c"
  line-strong: "#36343c"
  line-gold: "#3d3526"
  ink: "#f3eee4"
  ink-dim: "#b1aca3"
  ink-mute: "#9b958b"
  accent: "#e3b341"
  accent-dim: "#8a6d22"
  accent-soft: "#e3b3411a"
  accent-line: "#e3b34159"
  accent-edge: "#e3b341a6"
  highlight: "#312a1c"
  on-accent: "#1b1204"
  good: "#199e70"
  good-ink: "#5cc48a"
  good-soft: "#142a20"
  good-line: "#2a5a43"
  warn: "#c98500"
  warn-ink: "#e0a63a"
  warn-soft: "#30281a"
  warn-line: "#7a5d1f"
  danger: "#e66767"
  ember: "#c95a46"
  dmg-physical: "#c4beb4"
  dmg-fire: "#cf4524"
  dmg-cold: "#86ccf7"
  dmg-lightning: "#ffe23d"
  dmg-chaos: "#8634c2"
  dmg-chaos-ink: "#a874e0"
  metal-hi: "#4a4332"
  metal-lo: "#1a170f"
  well: "#050506"
  sky-amber: "#e8963a"
  sky-silver: "#cfd5e0"
  wraith-eye: "#cdeeff"
typography:
  hero-title:
    fontFamily: "Cinzel, EB Garamond, ui-serif, Georgia, serif"
    fontSize: "46px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0.02em"
    textTransform: "uppercase (CSS)"
  wordmark:
    fontFamily: "Cinzel, EB Garamond, ui-serif, Georgia, serif"
    fontSize: "16px"
    fontWeight: 700
  page-title:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0"
  section-title:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0"
  card-headline:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "26px"
    fontWeight: 700
  title-sentence:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "18px"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "0"
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  body-mobile:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  pill-label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  figure-code:
    fontFamily: "Geist Mono, ui-monospace, Menlo, monospace"
    fontSize: "14px"
    fontWeight: 400
rounded:
  sm: "4px"
  default: "6px"
  lg: "10px"
  xl: "14px"
  pill: "999px"
spacing:
  card-pad-mobile: "20px"
  card-pad: "28px"
  card-pad-v2: "24px"
  card-gap: "20px"
  section-pad-mobile: "46px"
  section-pad: "72px"
  gutter: "20px"
  tap-min: "44px"
  page-max: "1180px"
components:
  button-primary:
    backgroundColor: "gold-gradient"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.default}"
    shadow: "glow-gold"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    border: "{colors.accent-line}"
    rounded: "{rounded.default}"
    height: "44px"
  button-quiet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    border: "{colors.line-strong}"
    rounded: "{rounded.default}"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-dim}"
    rounded: "{rounded.default}"
    height: "44px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.default}"
    height: "44px"
  input:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.default}"
    height: "44px"
  card:
    backgroundColor: "transparent"
    border: "{colors.line-gold}"
    rounded: "{rounded.lg}"
    shadow: "card-v2"
  card-data:
    backgroundColor: "card-hi → card"
    border: "{colors.line-gold}"
    rounded: "{rounded.lg}"
    shadow: "card-v2"
  chip:
    typography: "{typography.pill-label}"
    rounded: "{rounded.sm}"
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-mute}"
    height: "56px"
---

# Design System: PoE2 Endgame Companion — Gilded Atlas v2

The source of truth is the owner's design system artifact (`Br4dRWWZjVDKYkiK7TUJdz`): its `README.md`, `tokens.css` and the "Gilded Atlas v2" block at the end of `components/bundle.css`. This file says how the site applies it. Copy values from those files; never guess one. The rollout is complete (#56–#61).

## Overview

**Creative North Star: "The Gilded Atlas", v2.** A jeweller's instrument laid over a star chart. Cinzel capitals for the name, Garamond titles in title case, Inter for everything you read, one gold for everything that matters, and colour otherwise reserved for damage types and status. Cards have soft 10px corners, warm gold-tinted edges and a deep soft shadow.

**The live sky stays (owner, 2026-12-16).** The constellation sky canvas and the brass astrolabe stay behind every page, as in v1. The static `starmap.svg` is added only in the Home hero and the character banner. This overrides the DS README, which keeps the star map to those two places.

**The data is the hero.** Data cards are solid (`--data-fill` = `--card`); no text is legible through them.

**One verdict per screen.** Every page opens on one thing to see first (the next step on Home, the grades and the verdict on a character). Everything else is a level quieter.

**Not:** a generic SaaS dashboard (blue accents, one radius on everything, floating white shadows), loud gamer RGB or neon, a copy of the game's own interface or art, or a light theme.

### Rollout state

v2 shipped in stacked PRs (#56–#61): tokens, Cinzel, icons and the starmap (PR 1); the site-wide re-skin of headings, eyebrows, cards, data panels, buttons, chips, inputs and focus (PR 2); the TopNav and the restyled phone tab bar (PR 4); Home: HomeHero and the ModuleCards (PR 5; the next-step panel replaced its progress strip and thread rail on 2026-12-27); Character › Overview: the CharBanner with the section tabs over every character tab, the verdict line, three GradeCards, Resistances & Cap, Max Effective Hit Taken, the damage split, the StepList and the Holding up / Gaps callouts (PR 6). The other character tabs keep their v1 markup (the Defence tab's plate included).

## Colors

One gold on warm near-black, a validated damage set, and a status set with `-ink` / `-soft` / `-line` tones.

- **Ground:** `page` behind everything; `card` (as a `card-hi` → `card` gradient) under every data panel; `surface` for Home cards, search and quiet buttons; `raised` / `overlay` for menus, sheets and dialogs; `sunken` for wells and inputs.
- **Lines:** `line-gold` is the card edge; `line` divides inside cards; `line-strong` borders controls and rows.
- **Text:** `ink`, `ink-dim`, `ink-mute` (15.5, 7.9 and 6:1 on `card`). `ink-mute` is the dimmest text allowed.
- **Gold:** `accent` is the only brand hue: primary actions (`--gold-gradient`), focus, the current nav item and tab, eyebrows of grade cards, page titles. `accent-soft` / `accent-line` / `accent-edge` are its wash, hairline and strong edge. `highlight` + `accent-edge` mark the one current step. `accent-dim` is never small text.
- **Status:** `good`, `warn`, `danger`; on tinted fills use `-soft` fill, `-line` edge, `-ink` text (≥6.7:1). Always with a word.
- **Damage:** `dmg-physical`, `dmg-fire`, `dmg-cold`, `dmg-lightning`, `dmg-chaos` (+ `-core`, `-edge`, and `dmg-chaos-ink` for icons and small marks). Validated with the dataviz palette validator; never hand-tweak, never borrow for decoration.
- **Atmosphere:** `sky-*`, `wraith-*`, `ember`, `foil-shine`, `astro-brass`: sky, astrolabe and companion only. The hero motto is `accent`.

## Typography

- **Cinzel** (`font-display`): the Home title, the nav wordmark and the motto. Uppercase via CSS. Nowhere else.
- **EB Garamond** (`font-heading`): titles in **title case with no tracking**. `h1`–`h4` carry no `text-transform` and no letter-spacing; `h1.hero-title` alone stays uppercase (+0.02em). Sizes: `page-title` 36px (gold text), `section-title` / `panel-heading` / `.h3` 22px in `ink`, `card-headline` 26px, `title-sentence` 650 18px for full-sentence titles.
- **Inter** (`font-body`): everything read or scanned. Body 16px (18px at ≤980px), `body-sm` 14px for meta and labels, `pill-label` 13px for chips and badges, button 600 14px. Figures use tabular nums.
- **Geist Mono** (`font-label`): kbd, code and pasted build codes. v2 has no uppercase mono labels. The `.eyebrow` and `.chip` classes are now Inter 13px sentence case; on the Character tabs `label-metric` and `tabular` are Inter too (`styles/character-tabs.css`); elsewhere the legacy `label-metric` / `figure` styles stay until the page's redesign.
- Sizes: 13, 14, 16, 17, 18, 22, 26, 36, 52, 64/76px. Home's short hero has its own pair, 46/28px on desktop and 30/19px on phones (`--text-hero-title`, `--text-hero-subtitle`). Sentences never go below 13px (12px only for captions).
- Sentence case in the source for UI text. Uppercase comes from CSS only, and only for the hero title, wordmark, motto and the category word of a grade-card eyebrow (small caps).

## Layout

One column up to `page-max` (1180px), centred, gutter at least 20px plus safe areas. One breakpoint: the mobile set at ≤980px (18px body, 20px card padding, 46px section padding), the desktop set from 981px (16px body, 28px card padding, 72px section padding; v2 step and module cards 24px; grade cards 14px 16px, 6px on phones, so the grades fit the first screen). Cards sit 20px apart. Every control is at least 44px tall. Wide content scrolls inside its own container; the page never scrolls sideways. Compact mode hides `data-compact-hide` blocks.

Media and container queries use range syntax, written the way Tailwind's `min-*`/`max-*` variants compile: `(width >= N)` for the larger set and `(width < N)`, never `max-width: N-1` or `N.98px`, for the smaller one, where N is the first pixel of the larger set. So the desktop set is `(width >= 981px)` and the mobile set `(width < 981px)`; the same holds for the other layout steps (480, 560, 621, 640, 721, 900, 1100, 1280). A pair always shares one N, so every width lands in exactly one side.

Navigation: above 980px the `TopNav` (logo and wordmark, plain links to Campaign, Checklist, Atlas, Character and Trade (`PRIMARY_LINKS` in layout/navLinks.tsx), the search field that opens the search dialog, the solid patch Badge, and the menu button for what changed and display options). From 981 to 1239px it tightens; below 1100px search is its icon. At ≤980px its links and search hide and the bottom tab bar shows Home, Campaign, Checklist, Character and More (`PHONE_TABS`). More is current only on pages no tab covers, and its sheet (`MORE_SECTIONS`) lists Atlas Tree, Campaign Reliquary, Farm (the ranked list), Trade search and About the data (`/methodology/`: data status, latest changes, how the numbers work, older changes folded), then Search and the Basic/Pro switch; it scrolls inside itself on short screens. Every public route is one tap from the bar or the sheet. Everyone gets the same header: no saved choice changes it. Hidden pages (`lib/pageAvailability.ts`: Start here, Builds) have no link anywhere, and `public/_redirects` sends their addresses to Campaign and to Character's builds. The bar sits in the TopNav's page fill and line-gold rule, Inter labels, the current tab in accent with the gold wash and a 2px top edge. Under 480px the bar shows the logo with a short "PoE2 / Endgame" and the docked companion; under 360px the logo alone. Compact mode hides the tab bar and keeps the links as icons. The companion then sits under the bar at the right. To fit all five it drops the wordmark below 621px and the patch Badge below 480px.

## Shapes: rounded by rank

There is no global radius override any more. Each surface takes its rank from the tokens (Tailwind `rounded-*` maps onto the same scale):

- `--radius-sm` (4px): chips, badges, the patch badge, small value plates.
- `--radius` (6px): buttons, inputs, selects, textareas, step rows, icon tiles, the search field.
- `--radius-lg` (10px): cards, panels, callouts.
- `--radius-xl` (14px): the character banner frame only.
- `--radius-pill`: meter bars, step numbers, the avatar button. Never cards.

Never one radius on everything. Square-by-design ornaments (rotated-square diamonds, the range bead, thread nodes, grade marks, engraved bar troughs) declare no radius and stay square. A pseudo-element overlay on a rounded card uses `border-radius: inherit`.

## Elevation & depth

Depth comes from the sky and one soft card shadow. No panel, card or bar uses `backdrop-filter`; only modal scrims (search, command palette) may blur.

- **Card** (`--card-v2`: `inset 0 1px 0 #ffffff0d, 0 10px 30px -12px #000000cc`): every card at rest, with a 1px `line-gold` edge.
- **Halo** (`--halo`, as text-shadow): lifts text on clear cards off the sky. Never on a solid panel (`data-surface="data"`) or bar, where it is a smudge.
- **Glow budget:** the primary button (`--glow-gold`), large grade marks and the avatar (`--medallion-glow`), the hero title. Nothing else glows.

## Components (shared re-skin, all pages)

The overrides live at the end of `src/app/globals.css` ("Gilded Atlas v2 overrides"): class rules in `@layer components` after the originals (so a Tailwind utility beside them still wins), element rules (headings, focus) unlayered like the rules they replace.

- **Card / Panel** (`.card`): 1px `line-gold`, `radius-lg`, `card-v2` shadow. Clear on Home; data panels (`data-surface="data"`) fill `card-hi` → `card`. Hover on hover devices still lifts the edge; an open collapsible card turns `accent-line`.
- **Buttons** (`.btn`, `shared/controls.tsx` `Button`): 44px, `radius`, 14px Inter 600.
  - `primary`: gold gradient, gold edge, `on-accent` text, `glow-gold`. One per view.
  - `secondary` (default): `accent-soft` fill, `accent-line` edge, `accent` text; hover `accent-edge` and a stronger wash.
  - `quiet`: `surface` fill, `line-strong` edge, `ink` text. The neutral partner beside a primary ("Analyse my character").
  - `ghost`: no fill or edge, `ink-dim` text.
  - `danger`: clear, `danger` text and edge.
- **Chips** (`.chip`): `radius-sm`, Inter 13px, sentence case, no tracking. Tone from the existing chip colours.
- **Eyebrow** (`.eyebrow`): Inter 13px, sentence case, `ink-mute`; a colour utility beside it still wins.
- **Inputs** (`.input`, `.select`, `.textarea`, text/search inputs, `select`, `textarea`): `radius`, 44px, `line-strong` edge, `sunken` fill; 16px text on phones so they don't zoom.
- **Focus:** one ring everywhere, 2px solid `accent`, 2px out (`--focus-offset: -2px` draws it inside a clipping box). SVG targets (the relic star chart) draw it as a 2px accent stroke.
- **Layers:** z-index comes from the `--z-*` scale in `tokens.css`, never a bare number for page chrome. Atlas full screen (`--z-atlas-full`), including the phone map view, sits above the phone tab bar (`--z-tabbar`).
- **Page headers:** below 981px the data line under the description is hidden (the banner and header badge name the patch).
- **Compare** (`components/character/CompareBoth`): one solid panel. The biggest gap in one sentence, the three grades side by side, then one table at every width: a stat, both values, the gap in figures and words, and two thin bars on one scale (gold for yours, grey for the build). Rows and the sentence come ranked from core; only what decides a fight is coloured as ahead or behind. Below 360px the label and bars take their own line.
- **Grade mark** (`components/v2/GradeMark`): the one way to draw a grade, on every Character tab and in Compare: a letter in a gold-edged diamond, toned by the grade, in three sizes. A score or a count of items is a line of its own, never in brackets beside the letter.
- **Grade cards** (`components/v2/GradeCard`): the mark, the area and one headline. On phones the rest folds behind a chevron so all three fit the first screen; a card with something to press (Retry) stays open.
- **Build header** (Character, Builds): one CharBanner with the build's name, class, level, source and "Change build", which opens the list, the paste box and Close build. A build's analysis never says "your": `useSay` turns core's sentences into "this build". The verdict, grades and first step fit 1440 × 900; the verdict and grades fit 390 × 844.
- **Meters** keep their damage colour when they are low; the weakest has a "Weakest" label or its gap to the cap.
- **Folded sections** (Character, Defence and Sheet): what repeats or explains the figures above it is an `Accordion` with a one-line summary. The Sheet opens on who the character is and what the numbers assume; Find opens every section with a match, and one button opens them all.
- **Waystone risk:** when every tier shown has the same risk, one line says it and the rows carry only the XP lost. A bar at 0% is empty.
- **Health checks:** every line of the figure ends at a star, inside the field.
- **Character engine notice:** one row under the banner (`CharacterStatus`); the reasons, the engine's line and the line-check note open from it. The phone's "Calculate every skill" button is on the Damage tab.
- **Home's next step** (`components/home/NextStepPanel`): the one gold-edged panel and the one primary button on the page. It names the step, one short reason and its place, beside the step's Reliquary card (a compass for a step without one). A step left behind in an earlier act is an amber row inside it. What it says comes from `lib/homeNext.ts`; title and button stay on the first screen at 390 × 844 and 1440 × 900.
- **Home tool cards:** each has its own figure in the corner (a road, a check mark, a shield, a compass), so no two cards look alike. Below 560px they are short rows with the icon beside the title and no figure. Each foot names its action.
- **Sky and footer:** below 981px the sky canvas is at 45%; the footer has a solid page fill at every width.
- **Atlas on phones (below 721px):** list first. The sticky bar holds the section tabs and Open map; under it the next-step card (step count and leg, name, the row's Basic/Pro reason, Prev / Tick / Next, View in tree), then the guide list in the page's own scroll, then the notes. The map shows only in the full-screen map view (Open map, View in tree, or a row's Map button): it covers the tab bar, keeps the safe areas, has the zoom / fit / locate controls and the step bar at its foot, and closes with Close map, Escape or back. Ticking only ever happens on a Tick button or a row checkbox. From 721px up the stage keeps the map with the list and notes under it.
- **Reliquary card** (`components/reliquary/ReliquaryCard`, `styles/reliquary.css`): a campaign reward as a stained-glass arch, six sizes. Lit has a gold frame, full colour and a round check; missing has a bronze frame and the same picture dimmed in CSS. The binder size is about 106 px wide on a phone, so its names are Garamond, its text is 12px or more, and it fills its slot. An unclaimed card can also be marked: next is in full colour with no check, missed (left behind in an earlier act) has an amber frame. Row and lead (Campaign), hand, deal and peek drop the name instead of shrinking it below 11px. Colours are the `--rel-*` tokens.
- **Reliquary book** (`components/reliquary/Book`, `styles/reliquary-page.css`): one spread, bound at the side on desktop and at the top on a phone. The left page has the only large card, with the reward as its headline and the page title kept small (22px, 18px on a phone) above it; the right page has the open act, where the next card is an empty mount marked "Next". Cards are sized by how many the act has, and the page's last line lists every reward still to get. A claimed card flies to the hand and an act change turns the page (`lib/bookMotion.ts`), both off with `cardsStill()`. Words: "Claim" and "Claimed" for the action, "Reliquary" for the place.
- **Card fans:** both are `LiveFan`, to go through by hand (`lib/fanMotion.ts`; the shapes are pure, in `lib/cardFan.ts`). The Reliquary's hand holds every claimed card: slide along it and the card under the finger rises while its neighbours part. Campaign's fan, in the box beside the route, shows six and deals the rest through as it is slid; "+N" moves it by five. In both, a tap raises a card and a tap on a raised card opens it; arrow keys and Enter do the same. Each plays once when first seen.
- **Full-size card** (`CardView`, `BigCard`, `styles/card-view.css`): the card grows out of where it was pressed and goes back there. The front is the whole picture with the name under it, never on it; it turns over to how to get it and the bonus picks. Tap turns, a sideways swipe goes to the next card, a pull down closes; buttons under it do the same.
- **Card motion** answers a tap or drag, so it also runs on phones, where the automatic effects tier is Still. Reduced motion and a reader's own pick of Still turn it off (`lib/cardMotion.ts`).
- **Reliquary sheets** (`components/reliquary/Sheet`, `styles/reliquary-page.css`): a native `<dialog>` in the card's gold frame, for the totals, several missed cards and a finished act. One primary button each.
- **Reliquary counts:** Home, `/reliquary/` and Campaign show the same count and, from the first claim, the same four figures, always from `totalsRow()`: Points, Spirit, Life, Resistances. Flat and percent Life stay apart, resistances are per element, and picked bonuses are never added in. Home's row leaves out figures still at 0. On `/reliquary/`, Points and Spirit have a thin meter to their maximum.
- **Campaign route** (`styles/reliquary-campaign.css`, states from `lib/campaignRoute.ts`): the six acts are diamonds on one gold line, with a pip for each reward (claimed gold, next outlined, missed amber); this replaces act tabs. Below it a thread runs through the act's rewards. The next one is a panel with the big card and the page's only gold button, later ones are rows with the steps in view, and claimed ones fold to a line that opens. Rewards missed in earlier acts sit above in amber: one in full, more behind one line. Everything else (zone route, league quests, totals, Forgemarks) is a closed line under the thread. From 981px the Reliquary box and the act notes are a 330px rail on the right; on phones they follow.
- **Claim words:** the action is Claim, and a reward is then Claimed. The Reliquary is the place its card goes.
- **Colours:** every colour in the style files is a token; a new literal gets a named token in `tokens.css` first.
- **Scroll hints:** a strip that scrolls sideways with a hidden scrollbar fades at the edge that has more (`ScrollFade` or `useScrollFade` + `data-scroll-fade`). Sticky solid bars are the exception: nothing may show through them.

### Still v1

- **Navigation**: the TopNav (layout/NavBar.tsx on components/v2/TopNav.tsx), the astrolabe behind it; the phone tab bar (styles/nav.css).
- **Engraved bar:** stays on every page except the v2 Overview screens, which use the Meter.
- **Split damage bar:** per-type segments in the fixed order physical, fire, cold, lightning, chaos, with the source labelled ("PoB calc" or "≈ est. mix").

### Constellation sky (signature, kept)

A full-page canvas of gold, pale, amber and silver stars joined by faint lines, with a lantern glow that follows a fine pointer. A brass astrolabe with gold section ticks sits behind the header. The user can dim it and lower the effects tier; reduced motion stills it.

## Voice (the caddy rule)

What to do, and one short reason. Default-visible text is at most 2 sentences (~140 characters). Label every number by where it came from (no label = read from the code, "PoB calc", "≈ est."); never call a code "stale". PoE 2 mechanics only: no crafting bench, Awakened gems or spell suppression.

### Basic and Pro copy

Guide text comes in two modes; the reader picks one with the Basic / Pro switch (Menu, and `DetailToggle` on a page). Basic is the default.

- **Basic:** the next action plus one line of why, in plain words, under the caddy rule above. No jargon without a gloss, no numbers the reader doesn't act on.
- **Pro:** the mechanics behind it, numbers with their source (same labels as above), and the edge cases. It may run longer; it still opens with the action.
- **Data:** a row's text is a `DetailText` (`{ basic, pro? }`, `src/lib/detailMode.ts`), rendered with `<Detail text={row.note} />`; extra Pro-only blocks go in `<ProOnly>`. A row with no `pro` shows its Basic text in Pro mode, so convert rows one at a time. The search index reads `basic` only.

## Motion

On user action only; `prefers-reduced-motion` turns every one off. Under reduced motion nothing moves (animations end at once; transforms, sizes and smooth scrolling change instantly), but colour, opacity and shadow transitions keep their own short durations so a hover or press still answers (globals.css). Fades 200ms, morphs 320ms, ease `cubic-bezier(0.2, 0.7, 0.2, 1)`; the gold-foil sweep once after the hero draws in; bars grow once on first view; cards answer hover with their edge.

## Do's and Don'ts

### Do
- **Do** copy values from the DS artifact's tokens and bundle; add a token to `tokens.css` before using a new value.
- **Do** keep the constellation sky and astrolabe behind every page.
- **Do** round by rank (sm / default / lg / xl / pill) and keep diamonds square.
- **Do** keep every data panel opaque (`data-surface="data"`).
- **Do** set titles in Garamond title case with no tracking; set sentences as `title-sentence`.
- **Do** keep every control at least 44px tall.
- **Do** split damage bars by damage type and list each skill once.
- **Do** keep the wraith clear of content.

### Don't
- **Don't** reintroduce a global radius rule or one radius on everything.
- **Don't** uppercase headings, eyebrows or chips; uppercase is CSS-only, for the hero title, wordmark, motto and eyebrow category word.
- **Don't** add a second accent, blue, neon or rainbow gradients.
- **Don't** glow anything outside the glow budget.
- **Don't** use `backdrop-filter` on a panel, card or bar.
- **Don't** use the damage colours for anything but their damage type.
- **Don't** add a light theme or copy the game's own interface, logos or art.
- **Don't** fake data to fill a mockup slot: a slot with no data behind it is left out.
- **Don't** show one figure two ways, or two patch stories, on one screen.
- **Don't** animate loading placeholders.
