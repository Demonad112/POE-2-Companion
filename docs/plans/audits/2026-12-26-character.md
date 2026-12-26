# Character page audit, 2026-12-26

Live site, `main` at #179. Ids are kept by later audits. "WT n" is row n of `.claude/skills/page-audit/character-walkthrough.md`.

| id | severity | width | what a player sees | likely cause | status |
|---|---|---|---|---|---|
| C1 | Major | all | What-if: ticking "+24% Chaos" raises chaos, but fire stays 75% and the grade goes up, although the swap removes a 36–40% fire line that only 18% of is spare | `apps/web/src/components/character/WhatIfPanel.tsx:44` adds the gain and ignores what the swap removes | open |
| C2 | Major | all | Overview says "Keep the Boots fire resistance line"; Defence suggests swapping that line out | `packages/core/src/advice/gear-review.ts:110` and `packages/core/src/recommend/gear.ts:560` don't check each other | open |
| C3 | Major | all | Three different "do this first": the headline says the amulet line, Next 3 steps starts with bigger physical hits, Gear marks Belt and an ungraded Helmet "Replace first" above the lower-graded Amulet (WT 1) | `apps/web/src/components/character/GearSlotGrid.tsx:85` ranks apart from `packages/core/src/advice/verdict.ts:86` | open |
| C4 | Major | all | A pasted poe.ninja character link says only "That isn't a Path of Building code or a supported link", with no next step (WT 3) | `apps/web/src/components/ImportBar.tsx:418` | open |
| C5 | Major | 280 | Defence: Life and Energy shield read "1,8…" and "3,7…" | `apps/web/src/components/DefensePanel.tsx:201` (`truncate`) | open |
| C6 | Major | 280 | Defence: the What-if card is cut off on the right: slider values, the Findings tile and the suggestion text | `apps/web/src/components/character/WhatIfPanel.tsx:155`, `:194` (likely the fixed three columns) | open |
| C7 | Minor | all | Gear card headline says "N% wasted resistance", the text under it says keep that line (WT 6, seen on two builds) | `packages/core/src/advice/gear-review.ts:110` with its headline | open |
| C8 | Minor | all | Damage says "No other skill in this code deals damage", then lists other skills as "Not estimated" | `apps/web/src/components/DpsMatrix.tsx:261` | open |
| C9 | Minor | all | With every resistance capped, Gear still says "Items that can close a resistance gap first" | `apps/web/src/components/character/GearTargets.tsx:255` | open |
| C10 | Minor | all | A build whose next step is "Nothing urgent" is told on Gear to "Upgrade the lowest-graded slot next" (WT 2) | unknown | open |
| C11 | Minor | 390 | "Analyse code" is below the first screen, against the 2026-12-22 decision that the main button stays above the tab bar (WT 13) | `apps/web/src/components/ImportBar.tsx:545` | open |
| C12 | Minor | all | Progress says "import again to see what moved" but not that an unnamed character is never saved (rest of WT 8) | `apps/web/src/components/character/tabs/ProgressTab.tsx:37` | open |
| C13 | Minor | all | The share card is titled "Path of Building build"; the page says "Your character" (rest of WT 10) | `apps/web/src/lib/shareCard.ts:109` | open |
| C14 | Minor | all | "EHP", "max physical hit" and "rubric" aren't explained where first shown (WT 9) | `apps/web/src/components/character/Showcase.tsx:160`, `packages/core/src/advice/verdict.ts:119` | open |
| C15 | Polish | all | What-if shows the defence grade as "0.46 / 0.50", everywhere else it is 92% | `apps/web/src/components/character/WhatIfPanel.tsx:221` | open |
| C16 | Polish | all | "Below T16 you lose over 20% XP", while T15 loses exactly 20% | `apps/web/src/components/Headroom.tsx:162` | open |
| C17 | Polish | all | The Sheet's Find box is 30 px tall, under the 44 px minimum | `apps/web/src/components/character/CharacterSheet.tsx:274` | open |
| C18 | Polish | all | A config choice comes before any result, in terms a new player won't know (WT 7) | `apps/web/src/components/ImportBar.tsx` | open |

## Walkthrough rows not carried over

- WT 4 (where to copy the code): the box and the line above it now say poe.ninja's character page or PoB2's Generate.
- WT 5 (XP tiers contradict each other): the card now says "Run T16"; only C16 is left.
- WT 11 (Load another opens above the old result): the form opens in view at both widths.
- WT 12 (Next step far down on a phone): still about 1,470 px at 390, but the headline with an action is on the first screen and the order is settled (TASTE.md, 2026-12-22).
- WT 14 (tabs wrap): settled, tabs wrap on purpose.
- WT 15 (hooded figure): has an accessible name.

## Checked

- **Page:** `/character/` at 280, 390 and 1440.
- **States:** empty, bad input (blank, garbage, two poe.ninja links, cut-off code), the example character, the Smith of Kitava Shield Wall reference code (390 and 1440), all seven tabs, Builds, Compare, Load another, Share card, Copy link, one What-if tick, targets, the userscript help.
- **Measured:** no sideways page scroll, no console errors, first keyboard stops in order.
- **Not checked:** real phones, screen readers, contrast, reduced motion, loading on a slow network, focus rings by eye, dialogs' focus trap, the in-browser calculator's "Calculate every skill", saved-character history across two imports.
