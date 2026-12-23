# Master plan: finish the site

Approved by Addy on 2026-12-22, checked against `main` @ `f80d860`. It replaces the earlier batches, which are in git history (`git show f80d860:docs/plans/master-plan.md`). Status and settled decisions are in [STATE.md](../../STATE.md); everything left for later is in [review-later.md](review-later.md).

The site should be ready to show on Reddit and Discord, to players just past the campaign, mostly on phones. Rule for every loose end: finish it, hide it, or leave it alone.

**Decided**
- Atlas traps and search strings both stay, without their "Unverified" labels. This is the only exception to the hide rule. 8 of the 9 traps and all 7 strings rest on one weak source, so finding a second one comes first in batch 6.
- `/dashboard` becomes a short endgame page with buttons to the Checklist and Atlas. It stays out of search engines. Saved farm plans are untouched.
- Where a confirmed row contains one unverified sentence, only that sentence goes. The row stays.
- Old entries in the What's new history stay as written.

---

# 1. Spec: what changes for players

| Page | Changes | Batch |
|---|---|---|
| **Home** | "Farm is on hold" goes. Totals become 31 steps and 41 Atlas entries. The page downloads less and appears sooner. | 1, 4 |
| **Checklist** | One step, one mistake, six patch rows, the tier table, Essence crafting and Trial of Chaos are hidden. No "Unverified" labels. | 1 |
| **Atlas** | One Ritual entry is hidden. Traps and search strings lose their labels. All five tabs, Traps included, fit on a phone without scrolling sideways. | 1, 2 |
| **Campaign** | Four league rows are hidden, and the banner stops mentioning Unverified rows. No card says "Filled after a live run". | 1 |
| **Character** | The "import is paused" note goes. All seven tabs can be reached on a phone without scrolling sideways. Old PoB codes get their quest rewards back, with one line saying so. The page warns you if a save fails or a short link can't be made. | 1–4 |
| **Builds** | On phones the filters sit behind one button, so the first guide appears near the top. | 2 |
| **Trade** | "Open on trade site" is reachable without a long scroll. Real text appears before the data loads. The "Console realms are unverified" sentence goes. | 1, 2, 4 |
| **How it works** (`/methodology`) | "On hold", "paused" and "Unverified" explanations go. | 1 |
| **`/dashboard`** | Short endgame page instead of "Farm on hold". | 1 |
| **Search, menus, companion** | Hidden rows no longer appear in search. On-hold and "import from poe.ninja" wording goes. | 1 |

**What stays the same:** the black-and-gold star look, no accounts, all saved progress and ids, the five builds, the desktop layout, "Written for 0.5" labels on confirmed rows, the browser calculator and where it runs, Farm hidden, and poe.ninja import off.

---

# 2. Everything batch 1 hides

**Whole sections**
- **Essence crafting** (Checklist): all 8 rows are unverified and the 6 rules above them have no source. Horror, Hysteria, Abyss, Battle, Enhancement, Body, Ruin, Sorcery (`ess-*`).
- **Trial of Chaos** (Checklist): 3 of 6 rules, all 11 modifiers and all 3 wagers are unverified. The 3 confirmed rules repeat a patch row that stays (`delta-trials`).
- **Tier table** in "Before your first map": T1, T6–T7 and T15. Only T11 would be left, and a checklist step already covers it.

**Single rows**

| Where | Hidden | Left |
|---|---|---|
| Checklist steps | "Pick your track: fast-track to T15, or park at T11" (`step-build-strength-fork`). The next step covers the T11 half. | 31 of 32 |
| Common mistakes | "Running Ritual tablets during the Bodach body-part maps" (`m-ritual-tablets-during-bodach-parts`) | 18 of 19 |
| "0.5.0 → 0.5.5" table | `delta-hall-spawns`, `delta-rakiata`, `delta-corrupted-nexus`, `delta-delirium`, `delta-azmeri`, `delta-trials-bonuses` | 4 of 10 |
| Atlas entries | Ritual quest passives (`cluster-ritual-quest-passives`) | 38 of 39, plus 3 forks |
| Campaign league rows | What Lies Sealed (Act 2), Blood Among the Filth (Act 3), Blood Behind Bars (Act 4), Blood Beneath the Tombs (Act 5) | 13 of 17 |

**Single sentences, row stays**
- `step-doryani-revival`: first tip.
- `step-chain-delirium`: the Recurring Nightmares sentence.
- `step-juiced-loop`: first tip.
- Glossary, Charm (`g-charm`): last sentence.
- Atlas points, Pro text: "Unverified: about 2 per Precursor Tower…".
- Trade: "Console realms are unverified."

**Labels and wording that go**
- Explanations of "Unverified" in the patch banner, menu, How it works and Campaign.
- "On hold" for Farm and "paused" for poe.ninja, everywhere except the What's new history.
- "Unverified" labels on the 9 traps and 7 search strings. The content stays.

**Already hidden with Farm, no change:** `breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `azmerian-wisps`, `forbidden-rites-ritual`.

**Nothing to hide in:** campaign acts, benchmarks, biomes, currency milestones, start classes, builds, 1.0 patch rows, memory forks.

---

# 3. Plan

Order: 1 → 2 → 3 → 4 → 5. Batch 6 (sources for hidden rows) is a separate chat afterwards. One branch and one PR per batch. Paths are under `apps/web/src` unless shown otherwise; tests under `apps/web`.

| Batch | Status |
|---|---|
| 1. Hide unfinished content | Done |
| 2. Phone layout at 390 px | Done |
| 3. Old PoB codes | Done |
| 4. Saving and speed | Done |
| 5. Final phone review | Merged; the Discord card check (step 4) is Addy’s |
| 6. 1.0 sources | Done; what is left is in review-later |

## Batch 1: hide unfinished content
**Tasks**
1. Add one filter, `lib/visibleRows.ts`: `isShown(row)` is true when `source.verified` is `confirmed`. Keep the raw data arrays and all ids; filter where rows are used.
2. Use it in:
   - the Checklist panels (`components/checklist/*`) and `components/campaign/CampaignChecklist.tsx`;
   - the Atlas entries, map and "Up next" card;
   - search, step lists and totals (`lib/{searchIndex,stepSummary,atlasRoute,roadmapOrder}.ts`, `data/{roadmapIndex,stepTitles,leagueQuests}.ts`, `hooks/useAtlasProgress.ts`, `components/fx/sky/progressData.ts`).
3. Hidden ids stay in saved data but never count as done, so no count can pass its total. `useAtlasProgress` already counts this way with `countIn`; reuse it.
4. Remove the three whole sections from the page, and rewrite the "0.5.0 → 0.5.5" summary, which names hidden rows.
5. Traps and strings: don't filter them, and draw no "Unverified" label in `TrapNodePanel.tsx` and `RegexPanel.tsx`. Leave `verified: "unverified"` in the data so batch 6 can find them. Source links stay.
6. Cut the single sentences. Keep `coreTips` indexes right where a tip goes.
7. Campaign cards: skip a checkpoint with no text instead of showing "Filled after a live run".
8. Remove on-hold and paused wording: `DataStatusList.tsx`, `data/dataStatus.ts`, `methodology/page.tsx`, `character/page.tsx`, plus `lib/companionTree.ts` and the poe.ninja text in search, which the brief missed. Keep the error shown for old poe.ninja share links.
9. `/dashboard`: replace the text of `FarmHold.tsx` and the page title. Keep `FARM_PUBLIC` and `noindex`.

**Tests**
- New `test/visibleRows.test.ts`: every id in section 2 is hidden; traps and strings are shown; saved ticks on hidden ids survive a load and save; done never exceeds total.
- New check on the built pages: no "Unverified", "Conflicting sources", "on hold" or "paused" outside What's new.
- Update existing tests that expect the old rows or wording, in `test/` (`homeStats`, `roadmapIndex`, `searchIndex`, `leagueQuests`, `launch`, `endgameProgression` and others) and `e2e/` (`pages`, `interactions`, `launch-hygiene`). Change only expectations this batch makes wrong.

**Done when:** the hidden rows are gone from pages, search and totals, old saves load with ticks intact, old `/dashboard` and `#` links open without errors, and the PR lists everything that disappeared.

## Batch 2: phone layout at 390 px
| Page | Now | Target | Files |
|---|---|---|---|
| Builds | Filters fill 500–900 px; first guide at 968 px | One "Filters" button showing how many are active; first guide starts on the first screen (above 844 px) | `components/builds/BuildPicker.tsx` |
| Character | Tabs are 692 px wide; Progress and Advanced start off screen | All seven tabs visible at 390 px, wrapped onto two rows | `CharacterTabs.tsx`, `styles/{character-tabs,overview-v2,v2}.css` |
| Trade | "Open on trade site" at 1,033 px | Button on the first screen | `components/trade/ManualPriceCheck.tsx` |
| Atlas | Tab bar scrolls sideways; Traps off screen | All five tabs visible, no sideways scroll | `AtlasCommandBar.tsx`, `AtlasGuideTabs.tsx`, `styles/atlas.css` |

- Keep swipe and arrow-key behaviour on the tabs, and tap targets at least 44 px high. Desktop doesn't change.
- **Tests:** one position test per row in `e2e/phone-layout.spec.ts` (reuse its `pageTop` helper). Unit test: active filters still apply while collapsed.
- **Done when:** the four position tests pass in CI, no page scrolls sideways at 390 px, and `TASTE.md` has one line on the pattern.

## Batch 3: old PoB codes
**Tasks**
1. New core module `packages/core/src/pob/quest-rewards.ts`. It adds missing quest-reward nodes to the active `<Spec>`, and `<VariantOverride>` entries for choice rewards. Reuse `decodePobExport`, `encodePobExport` and `legacyQuestRewards`.
2. Decide whether a code is old by running `codeBreakdowns` with and without the rewards and comparing both to the totals saved in the code:
   - **Rewards fit clearly better:** add them, show one short line, and name any reward that couldn't be counted (Qimah has no node).
   - **No rewards fits clearly better:** leave the code alone.
   - **Neither is clear:** leave the code alone, hide the calculator's extra results, and show only the saved totals.
3. **Test the detection first.** It is an untested idea. If it can't separate the reference codes, use the "neither is clear" path for every code with no rewards, and tell Addy.
4. Apply it to all three users: main run (`character/page.tsx`), Reference slot and Item builder, through `lib/usePobEngine.ts` and `lib/calcEditedCode.ts`. Keep the original code as the status key and as what gets saved and shared.
5. Export choice effect ids with `tools/pob2/export/tree.lua` and `build-tree-pob.mjs`; don't type them in. Stay on PoB2 `fe64d19`.
6. Remove the two `Buffer` fallbacks (`export.ts:124`, `item-edit.ts:27`).

**Tests:** core tests on the codes in `packages/core/test/pob2/poe2db-1-0/*.code.txt`, never the re-saved ones. Cover old, new, new with no rewards, unclear, and an input set to `false`.

| Build | Expected stats matching |
|---|---|
| Smith | 105 of 116 |
| Essence Drain Lich | 110 of 118 |
| Oracle | 114 of 118 |
| Shadow | 114 of 114 |
| Despair Lich | 107 of 115, unchanged |

**Done when:** those numbers are met or each difference is explained, Smith's unreserved Spirit matches, coverage floors hold, and no engine release was needed.

**Findings from testing (2026-12-22)**, with a throwaway script on headless PoB 0.27.0. Matching before the fix: Smith 98 of 116, Essence Drain Lich 83 of 118, Oracle 94 of 118, Shadow 101 of 114, Despair Lich 107 of 115 (all its stat rewards are switched off). The script's totals can differ by one or two from the page's.

**How to add them.** Append node ids to `nodes` on the active `<Spec>`. A choice also needs `<VariantOverride nodeId="…" effectId="…"/>` inside that Spec's `<Overrides>`. No engine release is needed.

| Stat reward (config key) | Node |
|---|---|
| `questAct 1ClearfellBeira` | 34570 |
| `questAct 1FreythornKing In The Mists` | 46213 |
| `questAct 1Ogham ManorCandlemass` | 17386 |
| `questAct 2Spires of DesharSisters of Garukhan Shrine` | 49308 |
| `questAct 3Azak BogIgnagduk` | 14354 |
| `questAct 3Jiquani's MachinariumBlackjaw` | 49123 |
| `questAct 4Eye of HinekoraSilent Hall` | 9654 |
| `questInterlude 2Khari CrossingMolten Shrine` | 48343 |
| `questInterlude 3Kriar VillageLythara` | 55625 |

A stat reward counts unless its input is `false`. A choice counts only when its input holds one of these texts:

| Choice | Node | Effect ids |
|---|---|---|
| Medallion | 22820 | Charm Charges 59392, Charm Effect Duration 53229 |
| Venom Draught | 52660 | Stun Threshold 51539, Ailment Threshold 1322, Mana Regeneration 23584 |
| Tribal Medicine | 61963 | 30% increased defences 53541, Armour/Deflection/Recharge 28333 |
| Tawhoa's Test | 30762 | Dexterity 27836, Lightning Resistance 24890 |
| Tasalio's Test | 61559 | Intelligence 29191, Cold Resistance 37405 |
| Ngamahu's Test | 7855 | Strength 28411, Fire Resistance 47471 |
| Goddess of Justice | 64768 | Life Flasks 37114, Mana Flasks 57480 |

The eighth choice, Qimah (Seven Pillars), has no node in 0.27.0, so it can't be counted. The generated data doesn't hold the effect ids yet: export them from PoB with `tools/pob2/export/tree.lua` and `build-tree-pob.mjs` rather than typing them in.

**What still differs, and why**
- **Smith, Armour 32,129 → 42,641** (and max hits and EHP with it): Smith's Masterwork (node 9988) adds 1,600 Armour that 0.26.0 did not count. Every other Armour source is the same in both versions, so the new figure is right by PoB's current rules.
- **Essence Drain Lich, damage over time +2%:** node 3492 now lowers the enemy's chaos resistance by 3.
- **`Spec:` increases:** 0.27.0 counts the quest rewards as part of the tree.
- **Despair Lich damage:** already accepted in #127.

**Open problem.** A 0.27.0 code with no quest rewards picked looks the same as an old one: neither has quest nodes, and no other marker was found in the saved files. The current test in `packages/core/src/pob/code-breakdowns.ts` (`savedBeforeQuestNodes`, line 367) treats both as old. Untested idea: `codeBreakdowns` already checks each stat's parts against the total saved in the code, so work it out with and without the rewards and see which fits. If neither clearly fits, treat the code as unclear.

## Batch 4: saving and speed
**Tasks**
1. **Failed saves** (`lib/storage.ts`, `lib/localStore.ts`): show one warning when the browser refuses a save. Before resetting unreadable data, copy it to a separate key, and never overwrite an existing copy.
2. **Short links** (`components/character/CopyLink.tsx`): when one can't be made, say so and copy the long link. Today it says "Link copied" either way.
3. **Trade:** show the real intro and labels before data loads. The skeleton already has the titles, but hidden from screen readers.
4. **Prefetch:** stop loading other pages early. Wrap `<Link>` once and use it in the nav, menus, footer and Home cards.
5. **Star map:** preload `images/starmap.svg` on Home only.

| Target | Now | Goal |
|---|---|---|
| Home download | 632 KB | 400 KB or less |
| Home largest paint, slow phone | 2.3 s | 1.6 s or less |
| Trade largest paint, slow phone | 4.2 s | 1.8 s or less |

Measure with a one-off script, not the e2e suite: 390×844, fresh profile, median of 3, 4× slower CPU, 1.6 Mbps, 150 ms.

**Tests:** unit tests for a refused save, unreadable data copied once, and short-link failure text. One e2e check that Home doesn't fetch other pages early.
**Done when:** the targets are met, or the measured number and reason are reported. `js-budget.json` doesn't change.

## Batch 5: final phone review
1. Find review skills with this prompt: `List the installed skills that help review a live website on a phone (layout, touch, accessibility, speed). For each, one line on what it checks. Recommend at most two. Install nothing.`
2. Go through every page on the live site at 390 px, plus one full path: open a build, analyse it, copy its link, open the link.
3. Fix only what is broken or marked unfinished. Everything else goes into `review-later.md`.
4. Addy pastes a share link into Discord and checks the preview card.

**Tests:** a failing test first for each fix.
**Done when:** the review finds nothing broken or marked unfinished, and the Discord card works.

**The site is finished when** batches 1 to 5 are merged with checks passing. Batch 6 (finding 1.0 sources for hidden rows) is a separate chat afterwards.

---

# 4. Rules for every batch

**Always**
- Read `STATE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `DESIGN.md` and `TASTE.md` first.
- Put analysis logic in core, not in the web app.
- Write the failing test first for each fix.
- Update `STATE.md` in the same PR and tick the batch in the table below "3. Plan". Merge once the PR has been reviewed and CI is green, without asking Addy. Then check the live site at 390 px and desktop width.

**Ask Addy first:** new dependencies, a new engine release, CI changes, or removing anything a player can see that section 2 doesn't list.

**Never**
- Change saved ids for progress, quests, Atlas or Character.
- Loosen a test, budget or rule to make something pass.
- Turn on poe.ninja import, or add Xbox or PlayStation import or trade wording.
- Reopen a settled decision in `STATE.md` without new evidence.
- Look up game facts online. List them in `review-later.md`.

**Code style:** match the file being edited, and keep a comment only when it explains why.

**Checks (verification for each batch)**
```bash
npm ci
npm run check
npm run test:coverage -w @poe2/core
npm run build -w @poe2/web
npm run js-budget -w @poe2/web
```
Browser tests run only in CI, unless Addy asks.
