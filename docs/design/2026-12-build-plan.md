# Build plan: Gilded elevation (2026-12)

Owner: Demonad112. Source of truth for the look: `apps/web/DESIGN.md` and `apps/web/TASTE.md`. Visual target: the design canvas linked in `docs/design/2026-12-elevation-critique.md`.

Work on one branch, `variant/20261211-gilded-build`, cut from `main` after PR #23 merges. Commit per task. At the end of each phase: run the checks, push, wait for the Cloudflare preview, post the preview link, and stop for the owner's review. Do not start the next phase until the owner says go.

## Checks at the end of every phase

1. `npm run check` (typecheck, lint, unit tests). Never lower a threshold or skip a test to get green.
2. `npm run build -w @poe2/web`.
3. Run `/impeccable critique` on the changed screens; fix anything rated high before pushing.
4. Push, wait for the Cloudflare preview comment, open the preview at 1440px and 390px wide.
5. Report: what changed, the preview link, the top 3 critique findings left, what to look at.

## Phase A: trust bugs (do first)

| # | Task | Done when |
| --- | --- | --- |
| A1 | Each skill appears once in the per-skill damage list. Merge groups of the same skill in `@poe2/core` (no analysis logic in the web app) and show "2 groups" on the merged row. | The reference build lists Hollow Resonance and Hollow Focus once each; a core test covers the merge; goldens updated with the cause. |
| A2 | One main-skill DPS figure everywhere. Overview tile, "Why these grades" and the Damage tab read the same value through one formatter. Find why 420,111 and 420,815 differ and use the value the code carries (provenance rules in CLAUDE.md). | The same number shows on all three; a test pins it. |
| A3 | One patch story on Home. Hero copy comes from `NEXT_PUBLIC_LIVE_PATCH`; the readiness panel is titled "Getting ready for 1.0" and says the site runs the live patch's data until the switch. | No screen shows 0.5.5 and 1.0 as the current patch at once. |
| A4 | The wraith never covers content. It docks in empty margin or the header (`components/companion`). | At 1440, 1024, 390 and 360px wide nothing it covers is text or a control (screenshots). |

## Phase B: Overview verdict plate (the demo moment)

| # | Task | Done when |
| --- | --- | --- |
| B1 | Verdict plate per DESIGN.md: one sentence-case verdict from the weakest axis's top finding, class and level under it. | Matches the canvas; verdict text comes from core, never typed. |
| B2 | Grade seals: three rotated squares (Defence, Gear, Damage), tone ring by grade, no side strip, no overall letter. Stamp in once, in order (320ms, the system ease); still under reduced motion. | Seals match the canvas; reduced motion shows no animation. |
| B3 | Ranked fixes with a cost chip from core's `Cost.kind`: Free, Passive, Gear, Currency; no chip when the kind is `unknown`. | Chips show on the reference build; unknown shows none. |
| B4 | Bring back the detailed "Why these grades": defence score bar against the rubric, holding up, gaps, cross-validated chip. | All four parts render from core data. |

## Phase C: Damage

| # | Task | Done when |
| --- | --- | --- |
| C1 | Primary skill leads: large name, hit DPS, a tall split bar with an inline legend, three stat tiles. | Matches the canvas. |
| C2 | Other skills: one compact row each, split by damage type, scaled to the primary; gold bar only when the code carries no split, labelled so. | No duplicates; splits labelled "PoB calc" or "≈ est.". |

## Phase D: Defence

| # | Task | Done when |
| --- | --- | --- |
| D1 | Headline names what kills you first and the best ceiling; one bar shows the gap to the health pool. | Matches the canvas. |
| D2 | Resistances and Largest hit side by side from 981px, stacked below. Then Pools, then the Waystone tier table with the recommended tier highlighted. | Checked at 1440 and 390px. |

## Phase E: Home

| # | Task | Done when |
| --- | --- | --- |
| E1 | Centred hero like the live site (patch chip, two-line title, motto, diamond divider, counts, pitch, data date, two buttons) over the astrolabe ring. | Matches the canvas. |
| E2 | Up next as a full-width card under the hero; "Where are you right now?" removed from Home (kept on Start here). | Matches the canvas. |

## Phase F: effects clean-up

| # | Task | Done when |
| --- | --- | --- |
| F1 | Loading placeholders stay still: remove the shimmer animation. | No infinite animation on any placeholder. |
| F2 | Remove the gold glow on `.thread-card:hover .thread-diamond` and the ember text glow on the motto (`app/globals.css`); keep the `0 1px 2px #000` legibility shadow. | `/impeccable detect` reports no dark-glow from site CSS. |
