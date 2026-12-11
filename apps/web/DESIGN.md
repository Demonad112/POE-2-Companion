---
name: PoE2 Endgame Companion
description: Path of Exile 2 character analysis and endgame guide under a live gold star-chart sky.
colors:
  page: "#08080a"
  surface: "#0d0d10"
  raised: "#151519"
  sunken: "#09090b"
  overlay: "#1c1b21"
  line: "#27262c"
  line-strong: "#36343c"
  ink: "#f3eee4"
  ink-dim: "#b1aca3"
  ink-mute: "#9b958b"
  accent: "#e3b341"
  accent-dim: "#8a6d22"
  accent-soft: "#e3b3411a"
  accent-line: "#e3b34159"
  on-accent: "#1b1204"
  gold-pale: "#f6dc92"
  gold-deep: "#b98a24"
  ember: "#c95a46"
  good: "#199e70"
  warn: "#c98500"
  danger: "#e66767"
  dmg-physical: "#c4beb4"
  dmg-fire: "#cf4524"
  dmg-cold: "#86ccf7"
  dmg-lightning: "#ffe23d"
  dmg-chaos: "#8634c2"
  metal-hi: "#4a4332"
  metal-lo: "#1a170f"
  well: "#050506"
  sky-amber: "#e8963a"
  sky-silver: "#cfd5e0"
  wraith-eye: "#cdeeff"
typography:
  display:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "0.02em"
  headline:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "36px"
    fontWeight: 700
    letterSpacing: "0.04em"
  title:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
    fontSize: "18px"
    fontWeight: 700
    letterSpacing: "0.04em"
  title-sentence:
    fontFamily: "EB Garamond, ui-serif, Georgia, serif"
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
  label-field:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  label:
    fontFamily: "Geist Mono, ui-monospace, Menlo, monospace"
    fontSize: "11px"
    fontWeight: 500
    letterSpacing: "0.08em"
  figure:
    fontFamily: "Geist Mono, ui-monospace, Menlo, monospace"
    fontWeight: 500
    fontFeature: "tnum"
rounded:
  none: "0"
spacing:
  card-pad-mobile: "20px"
  card-pad: "28px"
  card-gap: "20px"
  section-pad-mobile: "46px"
  section-pad: "72px"
  gutter: "20px"
  tap-min: "44px"
  page-max: "1180px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-dim}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  card:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.card-pad}"
  card-data:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.card-pad}"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink-dim}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "1px 8px"
    height: "22px"
  segment-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "44px"
  segment:
    backgroundColor: "transparent"
    textColor: "{colors.ink-mute}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "44px"
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-mute}"
    height: "56px"
  grade-seal:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.accent}"
    rounded: "{rounded.none}"
    size: "88px"
  verdict-plate:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.card-pad}"
---

# Design System: PoE2 Endgame Companion

## Overview

**Creative North Star: "The Gilded Atlas"**

The site is a chart of the Atlas at night. A live gold constellation sky, with a brass astrolabe turning behind the header, fills the whole page and never goes away. Everything you read sits on top of it as forged metal and engraved gold: square panels edged in 1px lines, uppercase Garamond capitals in gold foil, and bars like bevelled metal troughs filled with glossy damage colours. The sky is the atmosphere; the panels are the instrument.

The look is tactile and forged, not flat. Weight comes from gold gradients on the primary action, progress fills and badges, from bevelled metal on every bar, and from the dark halo that lifts text off the sky. That weight is spent on purpose: the page is near-black, ink is warm off-white, and gold marks what matters (the primary action, the active state, a heading, a rule). Data panels are opaque so star lines never cross a number.

It is dense because it is read in glances on a second monitor mid-session or on a phone between maps. Hierarchy is carried by type family (serif capitals for names, sans for reading, mono for figures and labels), not by size jumps or colour noise.

The site is not a generic SaaS dashboard (rounded cards, blue accents, soft drop shadows), not loud gamer RGB or neon, not a copy of the game's own interface or art, and has no light theme.

**One verdict per screen.** Every page opens on a single thing to see first: the next step on home, the three grade seals and the verdict on a character, what kills you first on Defence, the primary skill and its damage split on Damage. Everything else on the page is quieter than that one thing. When two panels compete, one of them steps down a level.

**Key Characteristics:**
- Near-black page under a permanent animated gold star-chart sky and astrolabe.
- Square everywhere: every radius is 0.
- Three type voices: EB Garamond capitals, Inter for reading, Geist Mono for figures and labels.
- Gold as metal: gradient fills and foil text, used on primary actions, progress, headings and active states.
- Damage-type colours are validated data colours, not decoration.
- Opaque data panels; clear home and hero cards that let the sky through.

## Colors

A warm near-black and bone-white palette lit by one gold, with a validated set of damage colours reserved for data.

### Primary
- **Atlas Gold** (`accent`): the brand. Primary buttons (as a gradient), the active segment and tab, focus rings, heading foil, the gold hairlines under the header and above the phone tab bar, the sky's stars. Variants: **Gold Leaf** (`gold-pale`) is the light top of the foil and sky glow; **Burnished Gold** (`gold-deep`) is the foil's dark foot and the astrolabe's brass; **Tarnished Gold** (`accent-dim`) is muted gold for secondary marks; **Gold Wash** (`accent-soft`) is the active-segment fill; **Gold Thread** (`accent-line`) is the hover and open-state edge.
- **Forge Black** (`on-accent`): text on gold.

### Secondary
- **Ember** (`ember`): the hero motto only (4.8:1 on the page).

### Tertiary (data only)
- **Physical Bone** (`dmg-physical`), **Fire Ember** (`dmg-fire`), **Frost Blue** (`dmg-cold`), **Lightning Yellow** (`dmg-lightning`), **Chaos Violet** (`dmg-chaos`): the five damage types, each at least 3:1 on `surface`. Used for bar fills, damage diamonds and per-type figures.
- **Verdigris** (`good`), **Amber Warning** (`warn`), **Blood Coral** (`danger`): status.

### Neutral
- **Night** (`page`): the page and theme colour.
- **Vault** (`surface`): opaque data panels, the phone tab bar.
- **Raised Slate** (`raised`), **Overlay Slate** (`overlay`): menus, popovers, skeletons, select options.
- **Pit** (`sunken`): inputs, selects and segmented rows, at 55-70% over the sky.
- **Iron Line** (`line`) and **Steel Line** (`line-strong`): every border; the strong line tops each card and frames controls.
- **Bone** (`ink`): body text and headings. **Ash** (`ink-dim`): secondary text and field labels. **Dust** (`ink-mute`): mono labels, placeholders, inactive tabs.
- **Forged Metal** (`metal-hi` to `metal-lo`) and **Well** (`well`): the bevelled bar trough and its inner well.

### Named Rules
**The Validated Damage Rule.** The five damage colours were checked with the dataviz palette validator against both surfaces. They mean a damage type and nothing else; never re-tint them by hand or borrow them for decoration.

**The Gold Is Metal Rule.** Gold appears as a material (gradient fill, foil text, hairline, focus ring), not as a flat tint across large areas. The flat `accent` hex is for lines, text and the active state.

## Typography

**Display Font:** EB Garamond (fallback ui-serif, Georgia)
**Body Font:** Inter (fallback ui-sans-serif, system-ui)
**Label/Mono Font:** Geist Mono (fallback ui-monospace, Menlo)

**Character:** Engraved Garamond capitals give names and headings the weight of an inscription; Inter keeps sentences readable at a glance; Geist Mono with tabular figures makes every number line up and look measured.

### Hierarchy
- **Display** (800, 64px desktop / 36px phone, line-height 0.95, uppercase, +0.02em): the home title only, ink plus gold foil.
- **Headline** (700, 36px, uppercase, +0.04em): page titles (`h1`-`h2`), part of the title in gold foil.
- **Title** (700, 18px, uppercase, +0.04em, gold foil): headings inside blocks.
- **Title, sentence** (650, sentence case, line-height 1.25; size set per use, one step above the sans it replaces): findings, steps and strategies whose titles are full sentences.
- **Body** (400, 16px desktop / 18px phone, line-height 1.6): reading text.
- **Field label** (500, 14px, sentence case, Ash): labels for prose values.
- **Label** (500, 11px mono, uppercase, +0.08em, Dust): labels for numbers, eyebrows, chips.

### Named Rules
**The Capitals Are Names Rule.** Uppercase Garamond sets names and panel headings of a few words. A sentence (a verdict, a finding, a step) is always `title-sentence`, however important. "A MARTIAL ARTIST USING STORM WAVE, MOSTLY LIGHTNING…" in capitals is the failure this rule exists for.

**The Eight Sizes Rule.** Every font size is one of 11, 12, 14, 16, 18, 22, 36 or 64px. Tailwind text sizes map onto these.

**The Three Voices Rule.** Serif for names, sans for sentences, mono for figures. Display type never sets data, and numbers are always tabular mono.

**The 11px Floor Rule.** 11px is only for uppercase mono labels and chips; sentences are 12px or more.

## Layout

One column of width up to 1180px, centred, with a gutter of at least 20px (more in safe areas). The home page is a 10-column bento grid on desktop (hero across the top, then 6 + 4, then a 2x2 of tool cards) that collapses to one column. Breakpoint values change in exactly one place: the mobile set up to 980px (18px body, 20px card padding, 46px section padding) and the desktop set from 981px (16px body, 28px card padding, 72px section padding). Cards sit 20px apart.

At 720px and below the four tools, plus a More button for the Endgame links and search, move to a fixed bottom tab bar (56px plus safe area) and the header keeps brand, search and patch. Compact mode hides decorative blocks (`data-compact-hide`) for fast scanning. Wide content scrolls inside its own container; the page never scrolls sideways. Every control is at least 44px tall.

## Elevation & Depth

Depth comes from the sky, not from stacked shadows. The page has three planes: the animated star sky (with an optional dim layer), translucent home and hero cards that let it through, and opaque data panels on top. Lift is done with a dark text halo, a 1px inner top highlight and a short dark shadow under cards; no panel or card uses blur or backdrop-filter. The one exception is the full-screen scrim behind the search and command dialogs (`backdrop-blur-sm`), which sits above everything while a modal is open.

### Shadow Vocabulary
- **Halo** (`0 1px 12px #000, 0 0 3px #000b`, as text-shadow): lifts all text on cards off the sky.
- **Card edge** (`inset 0 1px 0 #ffffff0b, 0 2px 10px -2px rgb(0 0 0 / .55)`): every card at rest.
- **Lift raised** (`inset 0 1px 0 #ffffff0b, 0 16px 40px -14px rgb(0 0 0 / .75)`): raised plates and overlays.
- **No bar glow.** Engraved bar fills carry only their inset top highlight and dark edge; the colour does the work. (The old 10px colour glow was dropped 2026-12-11: it read as a generated-UI glow and was clipped by the well anyway.)

### Named Rules
**The No-Blur Rule.** No backdrop-filter on any panel, card or bar: it makes every panel its own compositor layer. Legibility over the sky comes from the halo and opaque data fills. Only modal scrims (search, command palette) may blur what is behind them.

**The Opaque Data Rule.** Any panel carrying numbers or prose to read is opaque (`data-surface="data"`). Only home and hero cards stay clear.

## Shapes

Square. Every radius is 0, enforced globally, including `rounded-full`. Form comes from 1px lines (Iron on the sides, Steel on top), gold hairlines that fade out at both ends, rotated-square diamonds (damage markers, the range thumb, the brand mark, ornaments under titles), and engraved ticks every 10% in bars.

### Named Rules
**The Diamond Is The Mark Rule.** The rotated square is the system's one ornament: the brand mark, damage markers, the range bead, grade seals, thread nodes. Prefer it over a new shape.

**The Square Rule.** No rounded corners anywhere. A circle appears only as a star or an icon stroke.

## Components

Forged and tactile: controls feel like cut metal plates edged in iron, with gold reserved for the thing to press and the state you're in.

### Buttons
- **Shape:** square (0), 44px tall, 16px side padding, 14px semibold Inter.
- **Primary:** gold gradient fill (Gold Leaf to Atlas Gold to Burnished Gold, top to bottom), gold edge, Forge Black bold text. Hover brightens 8%.
- **Secondary:** clear with a Steel Line edge and Bone text; hover turns the edge to Gold Thread.
- **Ghost:** no edge, Ash text; hover to Bone.
- **Danger:** Blood Coral text and edge at 70%; hover fills 10% coral.
- **Focus:** one ring everywhere, 2px solid gold, 2px clear of the edge (inside for clipped rows).

### Chips
- **Style:** clear, Steel Line edge, 11px uppercase mono at +0.1em, 22px tall, no halo.

### Cards / Containers
- **Corner Style:** square.
- **Background:** clear on home and hero; opaque Vault on data panels.
- **Shadow Strategy:** Card edge at rest (see Elevation).
- **Border:** Iron Line sides, Steel Line top; hover turns the edge to Steel; an open collapsible card turns Gold Thread.
- **Internal Padding:** 20px phone, 28px desktop; collapsible cards pad the summary (14px x 18-28px) and body instead.

### Inputs / Fields
- **Style:** square, 44px, Steel Line edge, Pit fill at 70% over the sky, 14px text (16px on phones so they don't zoom).
- **Hover:** edge to Gold Thread. **Focus:** the gold ring. **Disabled:** 50% opacity.
- **Select:** same box with a chevron drawn as two small gold triangles.

### Segmented control
- **Style:** a row of square cells on an Iron Line, Pit fill at 55%; inactive cells Dust text.
- **Hover:** Bone text with a 2px Gold Thread underline. **Active:** gold text, Gold Wash fill, 2px solid gold underline (inset, so the row never shifts).

### Navigation
- **Desktop header:** brand in gold Garamond capitals with the diamond mark, icon-plus-label links in Inter, a mono search field with a keyboard hint, a gold-edged patch chip; a 1px gold hairline under it, fading at both ends; the astrolabe turns behind it as you scroll.
- **Phone tab bar:** fixed, opaque Vault, five cells (the four tools, then More) with icon over 12px uppercase Garamond; Dust at rest, Bone on hover, gold with a top marker when current; a gold hairline along its top edge.

### Engraved bar (signature)
A bevelled metal trough (Forged Metal gradient, black edge) holds a deep Well with engraved ticks every 10%. The fill is glossy and hatched in the damage colour, with a bright 2px leading edge and no outer glow; a gold pin marks a cap; the value sits on a sunken plate. Fills grow once on first view.

### Home hero (owner exception)
The home hero keeps the live site's centred block: patch chip, the two-line title (first line in gold foil), the Stay Sane Exile motto in letter-spaced ember capitals, a diamond divider, the four counts, the one-line pitch, the data date and the two buttons, over the astrolabe ring. This is an owner decision (2026-12-11) and overrides the eyebrow, letter-spacing and counts-strip rules for this block only. Up next follows as a full-width card. "Where are you right now?" lives on Start here, not Home.

### Grade seal (signature)
Each graded axis (Defence, Gear, Damage) is a seal, not a coloured strip: an 88px rotated square (64px on phones) with a 1px Steel edge and a gold inner hairline, Pit fill, the letter in 36px Garamond 800 centred upright. The grade tone (good for S and A, gold for B, warn for C, danger for D) colours the letter and a 2px inner ring, never a bar down one side. The axis name sits under the seal as a mono label, and one short reason under that. The three seals sit in a row and are the first thing on a character page. They stamp in once on first view (scale 1.08 to 1, 320ms, the system ease), in order; reduced motion shows them still. There is never an overall letter: each axis is graded on its own.

### Verdict plate (signature)
The top of a character page. Left: class and level as a mono label, then the verdict as one `title-sentence` line at 22-36px ("Physical hits kill you first, at 5,182."). Right: the three grade seals. Under both, a row of four Stat tiles (main skill DPS, killed by, life, energy shield) and the four resistance figures. Opaque `surface`, Steel top edge, gold hairline under the verdict. The verdict names the weakest axis's top finding; it is read from the analysis, never typed.

### Split damage bar
An Engraved bar whose fill is cut into the five damage colours in the split PoB gives, in the fixed order physical, fire, cold, lightning, chaos, each segment hatched, with a 1px dark seam between segments. The primary skill's bar is full width and its row is expanded; other skills scale against it. A skill appears once per list: two groups of the same skill merge into one row with a count. The split's source is labelled ("PoB calc" or "≈ est. mix") under the bar.

### Ranked fix
Next steps are a ranked list (the number carries the rank, so it earns its numeral). Each row: rank in a gold-edged square, the action as `title-sentence`, one reason, then a cost chip from core's `Cost.kind` (Free, Passive, Gear, Currency; no chip when the kind is `unknown`) and the two actions. A free fix outranks an equal one that costs currency, and the chip says why it is first.

### Constellation sky (signature)
A full-page canvas of gold, pale, amber and silver stars joined by faint lines, with a lantern glow that follows a fine pointer. A brass astrolabe with gold section ticks sits behind the header. The user can dim it (50% Night) and lower the effects tier; reduced motion stills it.

## Do's and Don'ts

### Do:
- **Do** keep the constellation sky and astrolabe behind every page; offer dim and effects-tier controls rather than removing them.
- **Do** use gold as metal: gradient on the primary action, progress fills and top badges; foil on headings; hairlines and the focus ring in flat `accent`.
- **Do** set every number in Geist Mono with tabular figures, labelled by an 11px uppercase mono label.
- **Do** make any panel with figures or prose opaque (`data-surface="data"`).
- **Do** keep every control at least 44px tall and every corner square.
- **Do** open every page on one verdict (see Overview) and step everything else down a level.
- **Do** set resistances and largest hit side by side from 981px, stacked below.
- **Do** split damage bars by damage type, and list each skill once.
- **Do** keep the wraith clear of content: it docks in empty margin or the header, never over a row of text.
- **Do** turn every motion off under `prefers-reduced-motion`; motion is a response to user action (fade 200ms, morph 320ms, `cubic-bezier(0.2, 0.7, 0.2, 1)`), plus the one-time foil sweep and bar growth.

### Don't:
- **Don't** build a generic SaaS dashboard: no rounded cards, blue accents or soft floating shadows.
- **Don't** go loud gamer RGB or neon: no saturated glows, no rainbow gradients, no colour beyond gold, the damage set and status.
- **Don't** copy the game's own interface, logos or art.
- **Don't** add a light theme.
- **Don't** use backdrop-filter or blur on any panel, card or bar; modal scrims are the only exception.
- **Don't** use the damage colours for anything but their damage type, or hand-tweak them without re-running the validator.
- **Don't** set a font size outside the eight-step scale, or set sentences below 12px.
- **Don't** set a sentence in uppercase Garamond or in mono capitals; mono capitals are for labels of a few words.
- **Don't** add template chrome: eyebrows above headings, meta strings joined with middle dots, letter-spaced captions, right-aligned mono notes in panel headers. Put the source note under the data it describes.
- **Don't** mark status with a coloured bar down one side of a card; tint the figure, the seal or a chip.
- **Don't** show two patch stories at once (a 0.5.5 hero over a 1.0 readiness list); the live patch switch decides one.
- **Don't** animate loading placeholders: they stay still (no shimmer).
- **Don't** put a colour glow on text or ornaments; the `0 1px 2px #000` legibility shadow is the only text shadow besides the halo.
- **Don't** show one figure two ways on one screen (420.1k and 420,111); round once, at one place.
