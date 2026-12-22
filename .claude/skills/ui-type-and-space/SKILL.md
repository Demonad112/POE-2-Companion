---
name: ui-type-and-space
description: "Type scale, hierarchy, numerals, spacing and layout rules for the PoE2 Endgame Companion site only (repo POE-2-Companion). Use when building or reviewing layout, headings, labels, tables, stat numbers or card spacing on that site, including when a page there looks cramped, messy, misaligned or hard to scan. Its tokens are site-specific, so do not use it for any other website, app, client project or document."
---

# Type and space

Most "ugly" UI is inconsistent spacing and an unclear type hierarchy, not missing decoration. Fix those first.

## Type roles (fixed jobs)
- **Cinzel** (`--font-display`): hero title, wordmark and motto only. Never headings or UI text.
- **EB Garamond**: section titles and the occasional display line. Tight leading (1.1-1.2), weight 700 (650 for `--text-title-sentence`), title case, no letter-spacing or uppercase.
- **Inter**: body, names, buttons. Body is `--fs-body` (16px desktop, 18px at <=980px), leading `--lh-body` (1.6); secondary text 14px. Item names are Inter 600, not Garamond.
- **Geist Mono** (`--font-label`): kbd, code and pasted build codes only. Figures are Inter with `font-variant-numeric: tabular-nums` so columns align; format numbers and dates with `Intl`. Labels, eyebrows and chips are Inter 13px sentence case (`--text-pill-label`), no uppercase labels. Hero numerals use `--text-hero-value`.
Use only the `--fs-*` tokens (11/12/14/16/18/22/36/64) or the `--text-*` roles in `tokens.css`, and keep any one screen to 4-5 of them. Sentences never go below 13px (12px for captions only). Hierarchy comes from size, weight and tone (`--ink`, `--ink-dim`, `--ink-mute`) together, not from colour.

## Spacing
Use a 4px base and 4/8/12/16/24/32/48 for gaps inside components. Space inside a group is smaller than space between groups (proximity does the grouping, so you need fewer borders). Card padding is `--card-pad` (20px, 28px desktop), section padding `--section-pad` (46px, 72px desktop), list gaps 8px. Prefer these tokens over new values. Align to one left edge. Cap body text at about 70ch.

## Layout rules
- Mobile first at 390px: stack, then add columns where the content fits; breakpoint-dependent tokens switch at 981px. The page never scrolls sideways (wide tables scroll inside their own container); let grids use `minmax(0,1fr)` (and `min-width:0` on flex children, `overflow-wrap:anywhere` on unbreakable text) so long names wrap instead of squashing neighbours.
- Tabular data is a semantic `<table>`. Lists over 50 rows get virtualized or `content-visibility:auto`.
- Inputs, selects and textareas are at least 16px on mobile, or iOS zooms the page. Never fix that by disabling zoom.
- `text-wrap: balance` on headings, `pretty` on paragraphs.
- Tap targets at least `--tap-min` (44px) on touch; keep primary actions in a consistent spot per card.
- Scannability: a reader should find the item name, the status and the next action in one glance. Put the number or verdict first, the explanation second.
- Truncate with intent: wrap names, clamp secondary lines, never clip a number.

## Common fixes
Mixed paddings across cards, three different grey text tones that look the same, uppercase applied to long text, numbers without `tabular-nums`, buttons of different heights in one row, and headings differing by weight only.
