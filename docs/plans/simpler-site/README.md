# Simpler site: plan index

Design settled by Addy on 2026-12-24; checked against `main` @ `f376093` (nothing newer on `main`, no open PRs). Separate from the finished master plan (in git history) at Addy's request. One file per batch so sessions can work side by side; batches 1 (#162), 2 (#163) and 3 (#175) are merged; the files of 1 and 2 are removed.

**Goal:** fewer pages, clearer ones. Players can analyse the five ready-made builds and compare them without leaving Character; Start here and Builds are hidden.

| Batch | File | Branch | Starts from | Runs with |
|---|---|---|---|---|
| 1 Character | done, #162 | `claude/gallant-maxwell-qmldg4` | `main` | 2 |
| 2 Hide pages | done, #163 | `claude/simpler-site-2-hide-pages` | `main`, then merged onto 1 | 1 |
| 3 About the data | done, #175: [batch-3](batch-3-about-the-data.md) | `claude/simpler-site-3-about-data` | 2 | 4 |
| 4 Ghost, backup, reset | [batch-4](batch-4-ghost-backup-reset.md) | `claude/simpler-site-4-ghost-backup` | 2, then merged onto 3 | 3 |

PRs stack and merge in the order 1, 2, 3, 4: hiding Builds before Character has the list would leave the builds nowhere. Nobody merges but Addy.

## Rules for every batch

- Never change: the storage key `poe2-endgame-companion:v1`, its format, any step or quest id, `public/examples`, the records in `src/data/starterBuilds.ts`, Checklist and Atlas content, Trade, `/dashboard`, the look.
- Phone and desktop browsers only: no console text, steps or checks.
- No "Where are you right now?" question anywhere. No site-name change, "report a mistake" link or tracking.
- Analysis and comparison logic goes in `packages/core`. Existing tokens and components only; touch targets at least 44 px.
- Write the failing unit test first. Run `npm run check`, then `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid npm run build -w @poe2/web` and look at the changed pages at 390 and 1440 px. Update e2e specs but don't run `playwright test`; CI does.
- Never loosen a test or budget to pass. A page that disappears from a list changes that list's test; nothing else does.
- Add a `docs/state/` file (and update `PRODUCT.md` / `DESIGN.md` where the batch makes them wrong) in the same PR. List small choices in the PR.
- Stop and ask Addy only if saved data could be lost, another branch is changing the same Home file, or a fact here is wrong in a way that changes what players get.

## Review focus

1. A returning player whose saved `playerStage` is `farming` gets the same header as everyone else (batch 2).
2. "Next: <Campaign step>" for an act other than the open one lands on that step, not on a closed act (batch 2).
3. Comparing with a listed build, then with a pasted one, never mixes the two results or loses the pasted build in that tab (batch 1).
4. Ticks for retired Campaign ids don't count as progress (batches 2 and 4).
5. An old `/methodology#…` link still lands with older changes folded (batch 3).
