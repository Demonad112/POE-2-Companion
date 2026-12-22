# Finish-line brief

Input for a new chat that writes the spec and plan. It records what Addy decided on 2026-12-22 and what was found while testing C3. Nothing here is built yet. Checked against `main` @ `f80d860` (#144).

## Goal

Finish the site so it can be shown on Reddit and Discord. The main areas come first: correct information that looks finished. Anything else can ship later as updates.

- **For:** players just past the campaign, mostly on phones, who want to know what to do next.
- **Rule for every loose end:** finish it, hide it or leave it alone.
- **Out of bounds:** anything outside the unfinished work below. The black-and-gold star look, no accounts, saved progress and the five builds on `/builds` all stay.

## Work to plan, in suggested order

The order is a suggestion; the batches themselves are decided. One batch, one PR.

### 1. Hide what looks unfinished

- Hide guide rows whose source is `unverified` or `conflicting` (`SourceRef.verified`). Keep confirmed rows from 0.5.x with their "Written for 0.5" label. Both labels are drawn by `components/shared/SourceFlag.tsx`, so filter on `verified`, not on how the label looks.
- If what is left of a section isn't useful on its own, hide the whole section. Trial of Chaos (`components/checklist/TrialOfChaosPanel.tsx`) is the likely case: its modifiers and wagers are typed into the component as unverified.
- Hidden checklist steps keep their ids and saved ticks, so they can come back.
- Farm stays hidden. Also remove what players can still see about it being "on hold" (`components/home/DataStatusList.tsx`, `app/methodology/page.tsx`, `data/dataStatus.ts`). The `/dashboard` route still needs an answer for old links.
- poe.ninja import stays off. Remove its "paused" message (`app/character/page.tsx`).
- Before building, list every row and section that would disappear, so Addy can see the list in the plan.

### 2. Phone layout: the four known problems

Measured at 390 px on 2026-12-22:

| Page | Problem |
|---|---|
| Builds | Filters fill 500 to 900 px; the first guide starts at 968 px |
| Character | The seven tabs are 692 px wide, so Progress and Advanced start off screen (`CharacterTabs.tsx`) |
| Trade | "Open on trade site" is at 1,033 px |
| Atlas map | The command bar scrolls sideways and "Traps" starts off screen (`AtlasCommandBar.tsx`) |

### 3. Old PoB codes (C3)

Put the missing quest rewards back into a code saved before PoB 0.27.0, before the calculator runs. Use it for the main run, the Reference slot and Item builder. Keep the C3 task that removes the two `Buffer` fallbacks (`pob/export.ts`, `pob/item-edit.ts`).

- When the totals saved in the code show it is old, add the rewards. The page says so in one short line, and names anything it could not count.
- When it isn't clear, don't change the code. Hide the calculator's extra results and show only the totals saved in the code.

The findings below cover the rest.

### 4. Saves and speed (the kept half of C4)

From C4 in `master-plan.md`, with its targets:

- Warn when a save fails, keep a copy of unreadable saved data, and say so when a short link can't be made (item 6).
- Trade shows its real text before the data arrives (item 2).
- Lighter Home: no early fetching of other pages, and preload the star map (items 1 and 3).

### 5. Final phone review

A light check that the site looks good, not an audit.

- Its first task is a short prompt that finds skills to help with mobile reviews.
- Then look at the live site on a phone. Fix only what is broken or still marked unfinished.
- Addy pastes a share link into Discord and checks that the preview card shows. It has never been confirmed live.

### 6. Afterwards, in another chat

Research 1.0 sources for the rows that batch 1 hid, and bring back what can be confirmed.

**Finished when:** batches 1 to 5 are merged, checks pass, the phone review finds nothing broken or marked unfinished, and the share preview works.

## Cut from the plan

- C5 and C6 (Farm list and planner data), and the full phone audit.
- C4 items 4, 5, 7, 8 and 9: the example-build freeze, offline cache cleanup, JS budget reset, short-link tests in CI and dead code.
- Catching up on patches after 1.0.0c hotfix 5. Spotting new patches stays a manual check.
- Usage tracking. Addy decided against it.
- Spell, trap and shield damage in core. The calculator covers it.
- The Tonight card (#136). Closed on 2026-12-22; its branch `claude/tonight-card` is still there.

## C3 findings

Tested with a throwaway script: the five original codes in `packages/core/test/pob2/poe2db-1-0/`, run through headless PoB 0.27.0 before and after adding the rewards. Stats that match the code:

| Build | Before | After |
|---|---|---|
| Smith of Kitava (the site's example) | 98 of 116 | 105 |
| Essence Drain Lich | 83 of 118 | 110 |
| Oracle | 94 of 118 | 114 |
| Shadow | 101 of 114 | 114 |
| Despair Lich (all stat rewards switched off) | 107 of 115 | 107 |

Smith's unreserved Spirit matches again. The script's totals can differ by one or two from the ones on the page.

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

The eighth choice, Qimah (Seven Pillars), has no node in 0.27.0, so it can't be counted. Generated data doesn't hold the effect ids yet: export them from PoB with `tools/pob2/export/tree.lua` and `build-tree-pob.mjs` rather than typing them in.

**What still differs, and why**
- **Smith, Armour 32,129 → 42,641** (and max hits and EHP with it): Smith's Masterwork (node 9988) adds 1,600 Armour that 0.26.0 did not count. Every other Armour source is the same in both versions, so the new figure is right by PoB's current rules.
- **Essence Drain Lich, damage over time +2%:** node 3492 now lowers the enemy's chaos resistance by 3.
- **`Spec:` increases:** 0.27.0 counts the quest rewards as part of the tree.
- **Despair Lich damage:** already accepted in #127.

**Open problem.** A 0.27.0 code with no quest rewards picked looks the same as an old one: neither has quest nodes, and no other marker was found in the saved files. The current test in `packages/core/src/pob/code-breakdowns.ts` (`savedBeforeQuestNodes`) treats both as old. Untested idea: `codeBreakdowns` already checks each stat's parts against the total saved in the code, so work it out with and without the rewards and see which fits. If neither clearly fits, treat the code as unclear.

## Rules

`master-plan.md` "Rules for every batch" still applies, with two changes from Addy:

- Batches in the approved plan can be merged when checks pass, without asking again.
- Hiding the rows and messages in batch 1 is approved.
