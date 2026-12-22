---
name: ui-design-critique-loop
description: "Designer workflow for the PoE2 Endgame Companion site only (repo POE-2-Companion) - explore options, screenshot, critique against a rubric, fix, re-check. Use when designing or redesigning a page or section of that site, comparing directions or layouts for it, or before presenting visual work on it as finished. Do not use for any other website, app or client project."
---

# Design critique loop

Pro designers get good results by comparing options and critiquing honestly, not by getting the first draft right. Do the same.

## Loop
1. **Frame** in two lines: who uses this, and what decision or action it must speed up. Copy real content and data from the site; never invent numbers or text (labelled synthetic fixtures are fine for robustness tests, never shipped). Every option keeps every existing feature on the page and stays in the Gilded Atlas v2 look (`apps/web/TASTE.md`).
2. **Diverge**: build 3 static options that differ in structure (layout, grouping, hierarchy), not just colour. Put them in one self-contained HTML file with tabs, outside `apps/web` (a temp dir, or `Demonad112/Endgame-app-designs` if it should be kept); no framework. Make 2-3 aspects switchable (e.g. encoding, detail level, order) with data-attributes and CSS so the user can compare cheaply.
3. **Screenshot** each at 1440 and 390 with Playwright (see poe2-site-rules) and actually look at the images.
4. **Critique** each with this rubric, naming concrete defects, not adjectives:
   - Hierarchy: is the one important thing obvious in a squint test?
   - Scan: can someone find name, status and action in 3 seconds?
   - Consistency: spacing, type roles, button sizes, icon style.
   - Accessibility: 4.5:1 text contrast (3:1 large text, controls, focus rings), colour not the only signal, visible focus, reduced motion.
   - Robustness: long names, empty/zero data, 390px, no overlap or horizontal scroll, shareable filter/tab state in the URL, no hydration mismatch from dates or stored state.
   - Restraint: what can be removed?
5. **Fix** the worst defect first, re-screenshot, repeat once or twice. Stop when remaining issues are taste, not defects.
6. **Recommend**: pick one option in two sentences, say what it costs (hydration risk, sort order baked into HTML, hooks to preserve), and say how it ports. Offer the runner-up only if the choice depends on a user preference.

## Habits
Compare against the real current page first, so you improve it rather than restyle it. Port a winning mockup into the React components in `apps/web`, keeping existing `data-testid` hooks. Use poe2-site-rules for tokens and checks, ui-type-and-space for rhythm, ui-depth-and-wow for polish. Report anything you did not check.

## With Impeccable (optional)
If the `impeccable` skill is installed, use it for a second opinion inside this loop: `/impeccable critique <page>` at step 4, `/impeccable layout`, `typeset` or `quieter` for a specific defect at step 5, and `/impeccable audit` then `polish` before shipping. `tokens.css` and poe2-site-rules override its suggestions. If it wants to create PRODUCT.md or DESIGN.md in the repo, ask first. If it isn't installed, run the loop as written.
