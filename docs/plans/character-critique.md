# Character page critique: what is left

A critique of `/character/` (Builds, analysis, Compare) at 390 and 1440 px on 2026-12-27 gave 23 findings, fixed in five parts. P1 misleads or blocks, P2 slows, P3 is polish. CHAR numbers have no link to C1 to C18 in the 2026-12-26 audit.

Rules: the page keeps its layout and findings are fixed in place (Addy, 2026-12-27). Nothing on the Overview is removed; rearranging and folding are fine. Analysis stays in `packages/core`. One part, one branch, one PR. Re-check each finding on the live site first and drop any that no longer holds.

| Part | Findings | Status |
|---|---|---|
| 1. One first fix | CHAR-8, 9, 10, 15 | Merged (#202) |
| 2. Compare | CHAR-1 to 6 | Merged (#203) |
| 3. Header and grades | CHAR-7, 11, 12, 13, 14 and two extras | Done in `docs/state/2026-12-27-fervent-feynman-xf5eys.md` |
| 4. Builds list | CHAR-23 | **Next** |
| 5. Other tabs | CHAR-16 to 22 | Waiting |

## Part 4: builds list

- **CHAR-23 (P2):** five plain rows and ten equal gold buttons, with nothing to help choose. Fix: show the grades, main skill and largest hit on each row, with one main action and Compare quieter.

## Part 5: other tabs

- **CHAR-16 (P2):** Defence shows resistances and largest hits several times and runs to 7,000 px on a phone; the Sheet runs to 12,900 px. Fix: merge repeats and fold sections.
- **CHAR-17 (P2):** the waystone table has four rows of "Low risk 0%" with bars partly filled at 0%. Fix: one line when all tiers agree, and an empty bar at zero.
- **CHAR-18 (P2):** the Damage tab says the code gives no number for other skills while it is still calculating, then shows them. Fix: say "Calculating" until it is done.
- **CHAR-19 (P2):** Gear and Defence keep the older style: square boxes, monospace figures, tracked capitals. Fix: Inter tabular figures, sentence case, radius by rank. Compare is done.
- **CHAR-20 (P3):** the Health checks drawing has a line ending in nothing and another crossing the "Proven immune" text. Fix: end lines at a star and clear the text.
- **CHAR-21 (P3):** Gear uses "PRE", "SUF" and "inc". Fix: Prefix, Suffix, increased.
- **CHAR-22 (P3):** dark text shadows look like smudges on solid panels. Fix: use the halo only on text that sits on the sky.
