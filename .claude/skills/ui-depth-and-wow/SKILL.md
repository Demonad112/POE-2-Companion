---
name: ui-depth-and-wow
description: "Depth, signature moments, accent discipline and motion rules for the Gilded Atlas look of the PoE2 Endgame Companion site only (repo POE-2-Companion). Use when a page or section of that site should look better, more premium, more polished, wow or less generic. Its tokens are site-specific, so do not use it for any other website, landing page, app or client project."
---

# Depth and wow, on a dark gold interface

"Wow" comes from restraint plus one memorable moment, not from adding effects. Generic UI has equal emphasis everywhere; designed UI decides what matters and spends its budget there.

## Method
1. **Pick the one thing.** Name the single most important fact on the screen (e.g. the worst gear gap). That gets the signature moment: oversized numeral, accent edge, or a bold shape. Everything else stays quiet. If two things shout, neither wins.
2. **Layer surfaces, don't box them.** Use the token ladder `--page` < `--surface` < `--raised` (data panels use `--card`), separated by `--line` hairlines, so depth reads from tone instead of borders on borders. Max three raised levels per screen; `--sunken` wells don't count. Inset (`--sunken`) for wells such as bars and tracks.
3. **Spend the accent.** `--accent` gold marks the primary action, the current state and at most one decorative flourish per viewport. Status colours (`--good`, `--warn`, `--danger`; `--good-ink`/`--warn-ink` for text) mean status only. Never decorate with them.
4. **Edges carry meaning.** `--highlight` fill with an `--accent-edge` border on the one current row, the `--card-highlight` hairline, or `--gold-text` on the page title only says more than a drop shadow. House style is crisp 1px lines with token radii (`--radius-sm` 4, `--radius` 6, `--radius-lg` 10, `--radius-xl` 14 for the character banner only). Glow only through existing tokens (`--glow-gold`, `--medallion-glow`); don't invent new ones.
5. **The texture is already spent.** The constellation sky is this site's one background effect. Don't add grain or new gradients on top; protect contrast with `--data-fill` under text and numbers.
6. **Motion confirms, never decorates.** User actions only: `--motion-fade` (200ms) and `--motion-morph` (320ms) with `--motion-ease`; animate `opacity` and `transform`, plus colour on small hover states; never `transition: all`. Reduced motion turns every one off. The only on-load moments are the existing foil sweep and bars growing once on first view; add no others.
7. **States are part of the design.** Hover, focus-visible (2px accent outline), active, disabled, empty and loading all need to look intentional. Skeletons mirror the final layout with no shimmer, native `<select>` gets explicit text and background colours, and a sticky header never covers the focused element.

## Check before shipping
Squint test (blur the screenshot: the one thing must still stand out), contrast at 4.5:1 for text and 3:1 for large text, control boundaries and focus rings, colour is never the only signal, no horizontal scroll at 390 and 1440. If an effect can be removed without anyone noticing, remove it.
