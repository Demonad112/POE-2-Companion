# Core damage for traps, shields and spells (STATE item 16)

Goal: the main skill of each 1.0 reference code within 25% of PoB's figure in core's fallback calculator. The browser PoB engine already covers these skills.

Rules: mechanics come only from the pinned PoB2 in `vendor/pob2`. Don't loosen the bar, tune numbers to fit a code, or widen a baseline without explaining it in the PR. Core ports a mechanic only when a core calculation uses it. One phase, one branch, one PR; Addy approves each merge.

| # | Phase | Before | Result or estimate | Status |
|---|---|---|---|---|
| 1 | Attack basics and traps | Fire Trap -96%, Shrapnel Trap none | -4%, -9% (measured) | Merged (#195) |
| 2 | Shield attacks: Shield Wall | -96% | -14% (measured) | Merged (#198) |
| 3 | Hit spells: Detonate Dead | none | about -20% (rough estimate, may miss) | Optional, Addy decides |
| 4 | Damage over time and granted skills | none | - | Not planned; the browser engine covers them |

The app shows an estimate only when `|codeDps / estimate - 1| <= 0.25`, so an estimate below PoB's must be within 20% of it.

## Phase 3, if approved

Needs the spell base table, crit and cast time, corpse life (32,956 x 12.5%), spell levels, spell crit lines, Arcane Surge and Sigil of Power. 64 damaging spells have no estimate today, but the result depends on buffs from other groups, and one missed buff puts it outside the bar.
