# Home opens on the next step

- **Done:** Home redesign, PR #197: a short hero, then the next step with its card, reason and one gold button; a one-line Reliquary row; one figure per tool card.
- **Now:** a player with nothing ticked starts on the first Campaign card, with a link to the Checklist beside it (it was the first Checklist step). Home, Campaign, the Reliquary and the companion take the next step from one rule, `lib/campaignNext.ts`: the first open card in the act the player is in. Open steps from earlier acts are "missed", and a bench never holds an act back.
- **Now:** the patch line ("Your 1.0.1 endgame guide…") moved from the hero to the foot of Home.
- **Settled:** Home's layout is "Next step first", picked from three (Addy, 2026-12-27).
- **Open:** `STATE.md` still names `ReliquaryPeekHand`; it is `ReliquaryRowHand` now. In compact mode at 280 px the companion covers the Campaign and Checklist links in the header (older than this change).
