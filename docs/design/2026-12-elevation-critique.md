# Elevation critique, 2026-12-11

Review of the live site (workers.dev) against upgraded-disco-companion (pages.dev), from owner screenshots at 1440px wide. Feeds the DESIGN.md additions and `apps/web/TASTE.md` in this PR. The visual target is the design canvas linked in the PR.

## Facts (seen on screen)

| # | Where | What |
|---|---|---|
| 1 | Character, Damage | Hollow Resonance (291,909) and Hollow Focus (1,064) each appear twice in the per-skill list. |
| 2 | Character, Overview | Main skill DPS reads 420.1k in the tile, 420,111 in "Why this grade", 420,815 on the Damage tab. |
| 3 | Home | Hero says "Your 0.5.5 endgame guide" and the chip says Patch 0.5.5, while "What works on day one" describes 1.0. |
| 4 | Character, all tabs | The wraith companion covers the right end of the "Load another character" row ("Path of Building build · L…"). |
| 5 | Character, Overview | The verdict is a full sentence in uppercase Garamond across two lines. |
| 6 | Character, Overview | Grade tiles mark tone with a coloured bar down the left side. |
| 7 | Home | "Where are you right now?" sits above the site title, so the first view opens on a question, not the product. |
| 8 | Damage, Defence | Panel headers carry right-aligned mono-capital notes ("Main skill read from your PoB code; others calculated by PoB"). |
| 9 | Defence | Resistances and Largest hit are stacked full width on desktop (pages.dev sets them side by side). |
| 10 | Overview | The pages.dev "holding up / gaps / defence 84% cross-validated" breakdown is gone. |
| 11 | Home (pages.dev) | Below the tool cards, about half a screen of empty sky before the footer. |

## Interpretation

- Every panel uses the same treatment (gold capitals heading, 1px frame, same padding), so no screen has a first thing to look at. On a projector this reads as a wall of equal boxes.
- Template chrome (eyebrows, middle-dot strings, letter-spaced captions) adds noise without information and is the most common tell of generated UI.
- 1–4 are trust problems in a product whose pitch is "every number is labelled and honest". They matter more than any styling.

## Recommended actions

1. Fix 1–4 first (data and layout bugs; owner queue).
2. Add the signature pieces now in DESIGN.md: grade seals, verdict plate, split damage bar with one row per skill, ranked fix with cost chip.
3. Restore 9 and 10 (owner keeps).
4. Home: title and "Up next" lead; the stage picker becomes a row under the hero; one patch story.

## Visual target

Design canvas (private until shared): https://claude.ai/artifact/UHTMUMpQR6FpzR4BtXCzLJ. Artboards: character overview (desktop and phone), defence, damage, home, and the live screens today for comparison. Cost chips on the fix rows are sample `Cost.kind` values until wired to core.
