# Handoff: Gilded elevation build (2026-12)

Read this first in a new session, with `docs/design/2026-12-build-plan.md`, `apps/web/DESIGN.md` and `apps/web/TASTE.md`.

## Done

- **Phase A** (trust bugs): merged in PR #26.
- **Phase B** (Overview verdict plate): on branch `claude/serene-keller-w1qete`, **draft PR #27**, one commit per task.
  - **B1 verdict plate**
    - Core adds `verdict()`, `weakestAxis()` and `sealNotes()` in `packages/core/src/advice/verdict.ts`, tested in `test/verdict.test.ts`.
    - The weakest axis is the lowest grade, then the lower 0–100 score, then the order defence, damage, gear.
    - The plate is `apps/web/src/components/character/Showcase.tsx`, styled in `src/styles/buildcard.css`.
    - "Killed by" is now "Largest hit".
  - **B2 grade seals**
    - 88px from 981px, 64px below, with a tone ring.
    - Stamp-in animation `seal-stamp` (320ms, `--motion-ease`); still under reduced motion.
  - **B3 cost chips**
    - `NextStep.cost` is set in core from the finding's `cost.kind`, or from a swap's new `StatSwap.costKind`.
    - Weak-hit tips and unknown costs get no chip.
  - **B4 "Why these grades"**
    - `components/BuildScore.tsx` shows the defence score bar against the `GEAR_SCORE` bands, Holding up, Gaps, the damage rubric and the Cross-validated chip.
    - It sits beside the Next steps from 981px (`.overview-pair`).
- **Phase A critique** (Home and Overview, two separate review passes, 24/40):
  - The P1 findings are covered by B1 and B2; F4 and F5 are fixed.
  - Left open: Home pitch contrast and the pitch hidden on phones (Phase E), the 1.0 readiness panel's weight (E), the ember motto glow (F), "Show all (3)" when there are only three steps, the middle-dot load-bar meta, and "Reset all progress" styling.

## Not yet run for Phase B (why PR #27 is a draft)

- Core and web unit tests and the typecheck passed. Nothing below has been run on the final commits:
  - `npm run check` (stopped partway).
  - The full e2e suite.
  - `/impeccable critique` on the new Overview.
  - The Cloudflare preview check at 1440 and 390px.
- E2E specs touched and never run:
  - `grades.spec.ts`: switched to `data-seal`, B4 assertions, new reduced-motion test.
  - `cost-chips.spec.ts`: new.
  - `interactions.spec.ts`, `character.spec.ts` and `build-site-link.spec.ts`: now use `#verdict-title`, `.vp-who` and `.bc-source`.
- In this container, the Playwright version the project pins can't find its browser. Pass `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`.

## Next

1. Finish the Phase B checks, in this order:
   1. `npm run check`
   2. `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid npm run build -w @poe2/web`
   3. The full e2e suite in the background, from `apps/web`: `npx playwright test --trace off`
   4. `/impeccable critique` on the Overview, fixing anything rated high
   5. Push, check the preview at 1440 and 390px, then mark PR #27 ready
2. Report and stop for the owner's review.
3. Then phases C (Damage), D (Defence), E (Home) and F (effects), each followed by a stop for review.

## Open decisions for the owner

- **Which axis the verdict names.** On pob2-own it is gear: "Your body armour wastes 43% lightning resistance over the cap." Gear is B while Defence and Damage are A. The canvas shows a defence verdict ("Physical hits kill you first"). If defence should lead, change the rule in core (`weakestAxis`), not the copy.

## Decisions already made (don't ask again)

- Use the session's assigned branch, cut from current main.
- Leave `NEXT_PUBLIC_LIVE_PATCH` unset until 1.0 is actually live.
- Keep the Farming Dashboard "What to farm in ${TIER_LIST_PATCH}" card.
- Wraith: 48px docked between 480 and 1319px, 64px from 1320px.
- Accept the stored DPS history drop, with no migration.
- One commit per task.

## Resume prompt

> Continue the Gilded elevation build in POE-2-Companion. Read `docs/design/2026-12-gilded-handoff.md`, then finish the Phase B checks on draft PR #27 (branch `claude/serene-keller-w1qete`). Run check, build and the full e2e suite (in the background), then `/impeccable critique` on the Overview, fixing anything rated high. Push, check the preview at 1440 and 390px, mark the PR ready, report, and stop for review.
