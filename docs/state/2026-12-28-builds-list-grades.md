# Character critique, part 4: builds list

- **Done:** Character critique part 4 (branch `claude/builds-list-grades`): CHAR-23. Each row of the builds list, on the Builds tab and under "Change build", shows the three grades, the main skill with its DPS, and the largest hit survived. Analyse is the one main action; Compare is a quiet text button.
- **Now:** the rows' figures are in `apps/web/src/data/buildFigures.ts`. `test/buildFigures.test.ts` works them out again with core from each shipped code and fails when they differ, so a data or PoB update may need them copied over.
  Essence Drain and Despair show no damage grade in the list, and the row says why: Essence Drain's code has damage over time only, and Despair's names no main skill with a damage figure. Once opened, the browser calculator grades them (A and S on 2026-12-28), from the skill it finds, Dark Consequences.
- **Open:** item 21: only part 5 (the other tabs, CHAR-16 to 22) is left, and it is next.
