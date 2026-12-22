# Review later

What the [master plan](master-plan.md) leaves out on purpose. Nothing here blocks finishing the site. A number such as "STATE 8" is the item in [STATE.md](../../STATE.md). Batches add to this list when they find something out of scope.

## Needs a 1.0 source (batch 6, a separate chat)

1. **The 8 traps and 7 search strings that stay visible without a label.** First, because players can no longer see that they rest on one source. Includes whether a Breach Hive still wastes Breach Tablet charges (STATE 8).
2. **Every row hidden in batch 1.** The list is in [section 2 of the plan](master-plan.md#2-everything-batch-1-hides).
3. **Guide rows still sourced from 0.5.x** (STATE 9), and the four Blood Basin league quests (STATE 10).
4. **Farm values** (STATE 4), and bringing Farm back (STATE 5).
5. Expedition Atlas points per boss: only the Aberration's 6 are sourced.
6. Soul Core text in `apps/web/src/components/AuditPanel.tsx`: which cores changed in 1.0.
7. Trial of the Sekhemas and Conquerors Castle: strategy details.

## Needs Addy

- Check on an Xbox whether a trade link opens the console realm.
- Cloudflare daily caps, including the share cap (STATE 14).
- Delete old branches, including `claude/tonight-card` from #136.

## Can wait

- **Freshness check** can't see 1.0 patches, so 1.0.0d and later must be spotted by hand (STATE 1).
- **`f13-proposal.md`** and the two code comments that point to it (STATE 13). The batch that would have removed them is cut, so the file stays for now.
- Link-import cache hit, never confirmed live (STATE 15).
- Damage for spells, traps and shields in core (STATE 16).
- Old saved farm plans (STATE 17).
- Flaky browser tests (STATE 18).
- The Qimah quest reward, which has no tree node in PoB 0.27.0.
- Usage tracking. Addy decided against it for now.
- The full phone audit, plus keyboard focus order, the calculator's timeout and out-of-memory handling, and an old tab left open across a deploy. None of these were tested.

**Cut from the earlier plan.** Details: `git show f80d860:docs/plans/master-plan.md`.

- Example build freezes for up to 645 ms on a slowed CPU (target was 300 ms).
- Offline cache stores a 39 KB file nobody uses on each release, and `/icons/*` has no one-day cache rule.
- JS budget counts the `noModule` file, and budgets sit above the real sizes.
- Short-link tests don't run in CI, because the build there has no `NEXT_PUBLIC_SHARE_API_BASE`.
- Dead code: `StarChart.tsx`, `useItemBuilderPlans`, `TYPE_ORDER`.
- Farm list at `/dashboard`: the ten sourced strategies, ranked.
- Farm planner data: five tablet modifiers become prefixes, `t-exp-remnant` becomes a 30–40% chance, two modifiers exist only on unique tablets, old Waystone modifiers go.

## UI batch (from the phone audit, not broken)

- Looks and hierarchy: items 9–17 of the "PoE2 Companion mobile UI audit" (repeated Character banner, tall page headers, no site name on phones, headline figures in mono, two-row Character tabs, stars behind text, long Builds cards, two Basic/Pro controls, tall Home cards).
- Android: the home-screen name "Endgame", Checklist and Atlas blocking on a slow CPU, landscape, 130% text, manifest screenshots.
- Atlas map node names overlap on desktop.

## Needs Addy's yes to remove or reword (batch 5 left them)

- "Guide in progress" on three Builds cards (the creators' own guides).
- How it works keeps a "Farm planner (1.0.0c rules, not in use)" archive; in Basic its heading has nothing under it.
- The Sheet still shows "Critical damage multiplier 0 ×" for a build that never crits (the code's own figure).

## Found during the batches

- (Batch 4) Saved data that parses but has one part in the wrong shape still loses that part with no copy (`salvage` in `lib/storage.ts`). Only data that can't be read at all is copied to `<key>:unreadable`.
- (Batch 2) Not checked on a real phone: the stuck Link card on `/trade` with the on-screen keyboard up, and the safe area on iPhone.
- (Batch 3) A pre-0.27.0 code is only judged when two checked stats match one way and none the other. With a single such stat, or only charm, flask or threshold choices picked, the engine isn't run on it.
- (Batch 3) The data doesn't tie the two +30 Spirit quest nodes to their acts, so either may be added for either reward. Totals are the same.
- (Batch 5) The header menu button measured 41 px tall in its 44 px box at 390 px; what overlaps it wasn't found.
- (Batch 5) Back closes menus through `CloseWatcher`; a browser without it still leaves the page. Not tried on a real Android phone.
