# Master plan: Duet content tasks, then Claude Code batches

Checked 2026-12-22 against `main` @ `db3041d`. Status and settled decisions are in [STATE.md](../../STATE.md).

## Context

The 1.0 data work has landed. What is left splits in two: wrong or old text, which is quick and low risk, and layout, logic and speed, which need code. The text goes first.

- **For:** PoE2 players, mostly on phones, and Addy, who starts each task in a fresh session.
- **Success:** no known wrong facts on the site, the next step is easy to reach on a phone, the calculator waits for a tap on phones, speed is no worse and lighter where measured, and saved progress still works.
- **Order:** content first. This replaces the earlier "phone layout first".
- **Old content:** remove it if it is dead. Keep 0.5.x advice that may still hold, with its patch shown.
- **Facts:** use only the research already done.
- **Merging:** the Duet tasks shipped as four PRs; each batch is one PR. All merge when CI is green.

---

# Section 1: Duet tasks

**Status: done on 2026-12-22.** D1 to D7 shipped as four PRs instead of seven:

1. **Site text:** D1, D2 and D3 (#134).
2. **Farm data:** D4 and D5 (#133).
3. **Docs:** D6, plus adding this plan to the repo (#132).
4. **Close out:** D7 (#135).

| Id | Task | Start | Risk |
|---|---|---|---|
| **D1** | Class facts on Start | Now | Low |
| **D2** | Act 6 route and reward status | Now | Low |
| **D3** | Checklist, boss and Trial of Chaos text | Now | Low |
| **D4** | Farm wording (hidden until C5) | Now | Low |
| **D5** | Tablet values (hidden planner) | Now | Medium |
| **D6** | Docs and stale comments | Now | Low |
| **D7** | What's new, STATE.md and a live check | After D1–D6 merge | Low |

D1 to D6 run in parallel because no two edit the same file.

---

# Section 2: Claude Code batches

**Status: C1 and C2 are done. C3 and C4 are next.** One PR per batch, in a fresh session. Short paths are under `apps/web/src`.

| Id | Goal | Main work | Needs | Risk |
|---|---|---|---|---|
| **C1** `phone-layout` | Advice and first actions near the top on phones | Next step under the grades (2,462 → ≤ 1,600 px), first checklist step (2,934 → ≤ 1,150 px), calculator starts on tap, 44 px tap areas, readable stat names, Sheet tab accessibility | D7 | Medium |
| **C2** `true-logic` | No wrong grades or silent failures | Damage grade edges, gear grade when gem data fails, data and checked patch labels, Atlas count on Home, freshness check | D7 | Low |
| **C3** `old-codes` | Older PoB codes keep quest rewards in the calculator | Nine stat rewards, then the eight choice rewards; explain the Armour gap | C1, C2 | Medium |
| **C4** `lighter-cleaner` | Faster Home and Trade, and saves that warn | Home download 632 → ≤ 400 KB, Trade paint 4.2 → ≤ 1.8 s, save warnings, short-link tests in CI, dead code | C1 | Medium |
| **C5** `farm-list` | Ranked list of ten sourced farms | Second switch, list view, then delete `f13-proposal.md` | C2, C4 | Medium |
| **C6** `farm-data` | Finish the planner data safely | C5–C9 become prefixes, C33 becomes a 30–40% chance, old Waystone modifiers go, old saved plans still load | C5 | Medium |

- **Parallel:** C1 with C2, then C3 with C4. C5 and C6 run alone.
- **C6 is optional for now.** It only feeds the hidden planner, so skip it until the planner returns if you like.

Before measurements were taken on the live site on 2026-12-22, through a proxy. Compare before and after rather than trusting the absolute times.

### C1: `phone-layout` (done 2026-12-22)

Measured on the same build machine, before and after: Next step 2,410 → 1,449 px, first checklist step 3,031 → 1,119 px, Start 2,068 → 405 px, Campaign 1,764 → 893 px. The Atlas ticks and More buttons already took a 44 × 44 px tap (the sizes below are what is drawn); the patch notice buttons were the short ones, 32 px high, and are now 44 × 45 px.

**Why it matters:** on a phone, a player scrolls three screens past charts before seeing what to fix.

| Measured at 390 × 844 | Today | Target |
|---|---|---|
| Character: Next step heading, example build | 2,462 px | ≤ 1,600 px |
| Checklist: first step checkbox | 2,934 px | ≤ 1,150 px |
| Start: first thing to tap | 2,048 px | ≤ 800 px |
| Campaign: first tick | 1,764 px | ≤ 900 px |
| Atlas: tick and More tap areas | 16×16 and 29×19 px | ≥ 44 px |

**Work**
1. **Character Overview:** put Next step right after the grade cards in the page order. On desktop keep today's two columns using grid areas, so nothing is removed. `components/character/CharacterResults.tsx`, `styles/overview-v2.css`.
2. **Calculator:** on phones (width under 981 px with a touch pointer) show a "Calculate every skill" button with the download size, and start only on tap. Desktop still starts by itself. iPhone and iPad stay excluded. One tap covers the Reference slot too. `lib/usePobEngine.ts`, `lib/pobEngineBrowser.ts`, `tabs/EngineStatus.tsx`, `CharacterStatus.tsx`.
3. **Yellow note:** show stat names, not ids such as `breakdown:life`. Put the labels in core beside `packages/core/src/reconcile/index.ts:231`.
4. **Checklist:** order becomes progress, Up next, Atlas points, steps, Waystone planner, Reference, Back up. `app/checklist/page.tsx`.
5. **Start and Campaign:** add a four-step jump row at the top of Start. On Campaign, collapse the reward totals to one line on phones. `app/start/page.tsx`, `components/campaign/CampaignChecklist.tsx`, `RewardTracker.tsx`.
6. **Tap targets and links:** give Atlas rows and the patch notice bigger tap areas without making them look bigger (`ClusterNode.tsx`, `MemoryForkBranch.tsx`, `BannerInfo.tsx`, `BannerDismiss.tsx`). Find out why hash links land about 200 px low (`HashHighlight.tsx`) and fix it.
7. **Accessibility:** fix the `dl` markup on the Sheet tab, and scan a character imported from a PoB code in `e2e/a11y.spec.ts`.

**Done when**
- New mobile tests in `e2e/` check each position in the table.
- A mobile test shows the engine makes no request before the tap and starts after it.
- The existing "above the fold" tests pass unchanged, and desktop screenshots show the same cards.
- Saved ticks and the import history survive a reload.
- `TASTE.md` has one line on the new order.

---

### C2: `true-logic` (done 2026-12-22)

Example build: kill time "0.4 s" and a score just under its band → "0.41 s", grade B. Blocked gem data: a gear grade without the main skill → "Not graded" with Retry. Header: "Patch 1.0.0" → "Data 1.0.0 · checked 1.0.0c". Home: "0 / 42 Atlas nodes" → "0 / 42 across all Atlas lists". Freshness: "matches" on a 0.5 source → a warning to check by hand. No golden file changed.

**Why it matters:** some grades and labels are wrong, and one failure hides itself.

**Work**
1. **Damage grade:** in `packages/core/src/score/damage-axis.ts` set `TTK_WORST_S = 0.1 * 2 ** (100 / 15)`, so 0.2, 0.4, 0.8 and 1.6 s score exactly 85, 70, 55 and 40. Show two decimals under 1 s. The example then reads "0.41 s", grade B. This aligns the score with the published rubric; the grade bands don't move.
2. **Patch label:** show both "data 1.0.0" and "checked 1.0.0c" (`PageHeader.tsx:36`). Don't change `CURRENT_PATCH`.
3. **Atlas count:** Home says "0 / 42" while Atlas shows 17, 3 and 5. Use one total or say what is counted (`components/home/ToolStatus.tsx:31`).
4. **Gear grade when gem data fails:** `lib/useGearReview.ts` returns `ready: true` on error, so gear is graded without the main skill. Show "not graded, couldn't load gem data" with a retry on Overview and Gear, and one line where other data files fail.
5. **Freshness check:** a source older than `CHECKED_GAME` must say "can't see 1.0 patches, check by hand", never "matches". `scripts/pob2/freshness.mjs` and its test.

**Done when**
- Tests cover the exact 0.2, 0.4, 0.8 and 1.6 s edges.
- A test with the gem file blocked shows no grade.
- A freshness test covers a source older than `CHECKED_GAME`.
- Any changed golden files are reviewed under `docs/runbooks/pob-upgrade.md` and explained in the PR.

---

### C3: `old-codes`

**Why it matters:** anyone with a code saved before PoB 0.27.0, including our own example, gets Spirit and Life that are too low in calculator results. The page's main totals come from the code and are not affected.

**Today:** the example matches 98 of 115 stats, and unreserved Spirit falls from -30 to -130.

**Work**
1. In core, add the missing quest nodes to an old code before the calculator runs: decode, edit the tree nodes, re-encode. Reuse `decodePobExport` and `encodePobExport`, plus the old-code check in `packages/core/src/pob/code-breakdowns.ts:360`. This covers the **nine stat rewards**, which match by identical text.
2. Use the result for the main run, the Reference slot and Item builder (`lib/usePobEngine.ts`, `lib/calcEditedCode.ts`).
3. For the **eight choice rewards**, sync the pinned PoB source and find how 0.27.0 saves a choice. Add them if the format is clear; otherwise list them on the page as not counted.
4. Explain the Armour rise (32,129 to 40,760), or record exactly what was ruled out.
5. Test from the original codes in `packages/core/test/pob2/poe2db-1-0/`, not the re-saved ones.
6. Remove the two `Buffer` fallbacks (`pob/export.ts:124`, `pob/item-edit.ts:27`). This takes Character from 257 KB to about 250 KB.

**Done when**
- Unreserved Spirit in the example is back to -30.
- Every stat that still differs is named with its cause.
- A code saved in 0.27.0 is unchanged by the new step.
- No test bar is loosened. No engine release is needed; if one turns out to be, stop and ask.

---

### C4: `lighter-cleaner`

**Why it matters:** less mobile data used, a Trade page that appears at once, and no lost progress without a warning.

| Measured on the live site | Today | Target |
|---|---|---|
| Home, total download on a phone | 632 KB, 262 KB of it other pages fetched early | ≤ 400 KB |
| Trade, largest paint, slow phone | 4.2 s | ≤ 1.8 s |
| Home, largest paint, slow phone | 2.3 s | ≤ 1.6 s |
| Example build, longest freeze, slowed CPU | 645 ms | ≤ 300 ms |
| Offline cache, unused file per release | 39 KB | 0 |

Method for before and after: Playwright at 390 × 844, median of 3, fresh profile. "Slow" is 4× CPU slowdown, 1.6 Mbps and 150 ms delay.

**Work**
1. **Early fetching:** turn off automatic prefetch in the tab bar and menus, and prefetch on touch or hover instead (`MobileTabBar.tsx`, `NavBar.tsx`, `EndgameMenu.tsx`).
2. **Trade:** show the real intro text and labels before the data arrives (`components/trade/ManualPriceCheck.tsx`, `TradeSkeleton`).
3. **Home:** preload the hero star map on Home only (`app/page.tsx`).
4. **Example freeze:** profile first, then split the work into smaller pieces. If that needs a rewrite, record the profile and stop there.
5. **Offline and caching:** skip `noModule` files in `public/sw.js`, and add a one-day cache rule for `/icons/*` in `public/_headers`.
6. **Saving:** warn when a save fails, and keep a copy of unreadable saved data before replacing it (`lib/storage.ts`, `lib/localStore.ts`). Storage keys don't change. When a short link can't be made, say so; today the long link is copied without a word (`components/character/CopyLink.tsx`).
7. **JS budget:** stop counting the `noModule` file and lower every budget to the real size plus 5%. This makes the check stricter. The reset must never raise a page's real allowance.
8. **CI:** build with `NEXT_PUBLIC_SHARE_API_BASE` set to a fake host, so the short-link tests run (`.github/workflows/ci.yml`).
9. **Dead code:** delete `StarChart.tsx`, `useItemBuilderPlans` and `TYPE_ORDER`. Keep `FARM_HREF` for C5 and all of `icons/v2`, which a test requires.

**Done when:** each target is met, or the PR gives the measured number and the reason. Pages visited once still open offline.

---

### C5: `farm-list`

**Why it matters:** "what should I farm?" is a main endgame question, and the site currently has no answer to it.

**Work**
1. Add a second switch beside `FARM_PUBLIC` in `lib/farmAvailability.ts` for the list only. The planner, Quick Picks and saved plans stay hidden and untouched.
2. Show the ten sourced strategies at `/dashboard/`, ranked by the tiers in `f13-proposal.md` §3, each with its tier, why, what you need and sources.
3. Leave out the four unsourced strategies, and check that D4 removed every "Div/hr" figure.
4. Turn on the menu, search, sitemap and companion links for the list, using the same switch.
5. Move the source list into `data/sourceMeta.ts`, then delete `f13-proposal.md` and its two code references.

**Done when**
- Tests show exactly ten strategies, no "Div/hr" text and no planner.
- Old `#farm-*` links open the list, and saved farm data is unchanged after a visit.
- `/dashboard/` stays within its JS budget.

---

### C6: `farm-data`

**Why it matters:** it finishes the planner's 1.0 data. The planner is hidden, so players see nothing until it returns.

**Work**
1. **Five tablet mods become prefixes**, with the same numbers: `t-magic-monsters`, `t-rare-monsters`, `t-monster-rarity`, `t-gold`, `t-experience`. Saved plans store each mod by id under prefix or suffix, so old plans must be moved on load, not dropped or shown as errors.
2. **`t-exp-remnant`** changes from +1 Remnant to a 30–40% Surpassing chance of one more Verisium Remnant. Its stat, label and scoring change with it.
3. **`t-ovs-boss-mod` and `t-ovs-hunted`** exist only on unique tablets (Cruel Hegemony, Season of the Hunt). Model that or remove them from regular tablets.
4. **Waystones:** remove item quantity, experience and gold, and set less recovery to 36–40%. Leave the rest unverified. Their evidence is poe2db's top-tier Waystone page: re-read it first, because other sources for these rows used RePoE, which this repo doesn't allow.
5. Recalculate the affected Quick Picks and fixtures.

Source for 1 to 3: https://poe2db.tw/Tablet, read 2026-12-22.

**Done when:** a test loads a farm plan saved before the change and nothing is lost, each changed row has its source and date, and untouched rows are the same.

---

## Not in this plan

**Drop**

| Item | Why |
|---|---|
| Blazing Critical auto-setup | Helps very few builds |
| Creator PoB codes | The six guide pages publish none |
| Ranking the four unsourced farm strategies | No 1.0 source; one belongs to a league that ended |
| Shrinking shared JS or splitting Checklist | 3–5 KB possible, and Checklist already paints in 1.4 s |
| Saving more pages for offline use in advance | Visited pages already work offline |

**Later, needs research**

| Item | What's missing |
|---|---|
| Automatic 1.0 patch check | A feed a script can read. GGG's patch-notes page needs a browser to load. C2 stops the false "matches" in the meantime. |
| Patches 1.0.0d to 1.0.0n | Only an unofficial mirror lists them. Confirm on GGG's site first. |
| Other Waystone values | Sources disagree |
| Tablet rows not on poe2db (`t-item-quantity`, `t-exp-artifact`, `t-exp-remnant-effect`, `t-del-progress`), and poe2db mods our file lacks | Decide whether to remove or add them when the planner returns |
| Whether a Breach Hive still wastes tablet charges | GGG's note doesn't say |
| Expedition Atlas points per boss | Only the Aberration's 6 are sourced |
| Blood Basin zones, and other 0.5.x guide rows | GGG or poe2db sources |
| Soul Core text in `components/AuditPanel.tsx` | Which cores changed in 1.0 |
| Farm planner | The Waystone values above |
| Trial of the Sekhemas, Conquerors Castle | Strategy details |

**Later, no research needed:** spell, trap and shield damage in core. It is large, and the calculator already covers it.

**Found on phones, not in a batch** (390 px, measured in a planning session on 2026-12-22)

- **Character:** the seven tabs run to 692 px, so Progress and Advanced start off screen (`CharacterTabs.tsx`).
- **Atlas map:** the command bar scrolls sideways and "Traps" starts off screen (`AtlasCommandBar.tsx`).
- **Builds:** the filters fill about 500 to 900 px, and the first guide starts at 968 px.
- **Trade:** "Open on trade site" is at 1,033 px.

**Not tested yet:** keyboard focus order, the calculator's timeout and out-of-memory handling, and an old tab left open across a deploy.

## Rules for every batch

**Always**
- Read `STATE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `DESIGN.md` and `TASTE.md` first.
- Put analysis logic in core, not in the web app.
- Write the failing test first for each fix.
- Update `STATE.md` in the same PR, merge when CI is green, then check the live site.

**Ask Addy first:** new dependencies, a new engine release, CI changes beyond C4 item 8, or removing anything a player can see.

**Never**
- Change saved ids for progress, quests, Atlas or Character.
- Loosen a test, budget or rule to make something pass.
- Turn on poe.ninja import, or add Xbox or PlayStation import or trade wording.
- Reopen a settled decision in `STATE.md` without new evidence.
- Look up game facts online. List them under Later.

**Code style:** match the file being edited, and keep a comment only when it explains why.

```ts
/** Each doubling of kill time costs 15 points, so the bands sit exactly on the grade edges. */
const TTK_WORST_S = 0.1 * 2 ** (100 / 15)
```

## Checks

```bash
npm ci
npm run check
npm run test:coverage -w @poe2/core
npm run build -w @poe2/web
npm run js-budget -w @poe2/web
```

```bash
cd apps/web && npx playwright test e2e/home.spec.ts e2e/character.spec.ts --project mobile -g "above the fold" --trace off
```

CI runs the full browser suite on each PR that changes code. After merging, open the changed pages on the live site at 390 px and desktop width, and compare them with the batch's targets.

## Start prompt for Section 2

Paste this into a new Claude Code session and change the id:

```text
Build batch C1 from docs/plans/master-plan.md in Demonad112/POE-2-Companion.

Pull main, then read STATE.md, AGENTS.md, apps/web/AGENTS.md, DESIGN.md, TASTE.md and the plan. Check that the tasks and batches it needs are merged and that its file references still match the code; if something moved, go by the code and tell me.

Do only this batch, under the plan's "Rules for every batch". Write the tests first. Open one PR and merge when green. Update STATE.md in the PR and mark the batch done in the plan.

At the end, tell me what changed for players, before and after numbers for each target, anything not done, and the next batch.
```
