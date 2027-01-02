# How the site behaves

What the live site does and why, one heading per page. Read the heading you need. When a PR changes one of these, change the line in the same PR. The limit is 12,000 characters (`scripts/check-claude-setup.mjs`). What is open is in GitHub issues (`npm run handoff`); decisions are in [decisions.md](decisions.md).

## Hosting and versions

- https://poe2-companion.demonad.workers.dev, Cloudflare Workers Builds from `main`. Bindings, limits and gotchas: [Cloudflare runbook](runbooks/cloudflare.md).
- **Versions** aren't copied here: game data and PoB2 commit in `packages/data/generated/version.json`, the browser calculator in `apps/web/pob-calc.lock.json`, the last reviewed game patch in `apps/web/src/data/checkedGame.ts`. How to move them: [PoB upgrade](runbooks/pob-upgrade.md).
- The freshness check reads PoE2DB (home page, newest `Version_*` page, newest hotfix).
- **About the data:** `/methodology/` holds data status and the changelog; `public/_redirects` sends the old changelog page there.
- **JS budget:** Campaign glossary links and the Home card hand (`ReliquaryRowHand`) load after the page to stay inside it.

## Off on purpose

- The Farm planner, Quick Picks, bosses and meta builds (`FARM_PUBLIC = false`), poe.ninja import (`NINJA_IMPORT_BLOCKED = true`), and the Start here and Builds pages (`START_PUBLIC` / `BUILDS_PUBLIC` = false in `lib/pageAvailability.ts`; `public/_redirects` sends `/start` to Campaign and `/builds` to Character's builds).
- To bring a page back, flip its flag and delete its redirect rows.

## Every page

- Page headers name the checked patch only when it differs from the data patch. Character and Farm keep their "Numbers from" source.
- **Damaged saves:** before a save that can't be read, or has a part in the wrong shape, is replaced, the raw text is copied to `<key>:unreadable`. An existing copy is kept. If the browser refuses the copy, nothing is written.
- **Narrow phones:** in compact mode under 480 px the companion sits under the header at the right. Under 360 px the card dialog's button labels wrap.
- **What is next:** Home, Campaign, the Reliquary and the companion share one rule, `lib/campaignNext.ts`: the first open card in the act the player is in. Open steps from earlier acts are "missed", and a bench never holds an act back.

## Home

A short hero, then the next step with its card, reason and one gold button. A player with nothing ticked starts on the first Campaign card. The patch line is at the foot.

## Campaign

A gold route line through the six acts. It counts 28 reward steps (26 permanent rewards and 2 benches); the zone routes of Acts 5 and 6 are folded and count nowhere. It opens on the act of the next reward. Claiming an act's last reward doesn't move the page on, so the claim can be taken back.

## Reliquary

An open book at `/reliquary/`, under More with Campaign as the current tab. Campaign ticks and Reliquary claims are the same data (`e2e/reliquary-sync.spec.ts`). A reward with a bonus pick asks for it before it can be claimed. "Edit claimed cards" is under the totals.

## Checklist

- Campaign, Checklist and Atlas share one browser save. Tabs with Web Locks take turns writing it. Browsers without Web Locks reread the latest save before each write, but simultaneous writes can still overwrite one another.

- "Before your first map" shows confirmed facts only, and it is first under Reference. The first step is "Open your first map from the Ziggurat Refuge", because Campaign already ends at Doryani.
- "Am I ready?" grades Mapping basics and the 3rd Ascendancy only: the level-85 and 5,000 life + ES pinnacle gates had no 1.0 source.
- The Waystone planner restates the Waystone engine step (magic below T6, then alchemy and stop at 5 modifiers), with glossary terms. Basic shows all three Atlas rules.
- Only the current phase's gauge marks a next segment, and phones hide the phase chips' small gauges. A finished checklist links the Farm list.
- The Basic / Pro switch tells screen readers which one is on. Labels are sentence case in Inter (every page header's label is too). The Atlas points card is on the Atlas page only.

## Atlas

Cluster, fork and trap text names no 0.5 patch in Basic. Which removed 0.5.5 node a 1.0 one replaces is in Pro only (`descriptionPro` in `data/atlasTree.ts`, `problemPro` in `data/trapNodes.ts`).

## Farm

`/dashboard` lists the ten sourced strategies in rank order (`FARM_LIST_PUBLIC` in `lib/farmAvailability.ts`). It is in the phone More sheet, footer, search and sitemap; the header keeps its five links. A row whose mechanic has shown Atlas nodes links to them (`/atlas?mechanic=...`, which opens the Mechanics tab; search results use the same link). A mechanic filter (behind a Filters button on phones) narrows the list; the order and ranks don't change, and the choice isn't saved.

## Character

- **Bad paste:** in the main paste box, text that isn't a code, and a code that was cut off, both say where to copy a full one. So does a cut-off code pasted under Builds, and any build that reads but fails to analyse; the raw error is never shown.
- **First fix:** every tab gives the same one, ordered in core (`rankReplacements`, `rankImprovements`). While a resistance is short, an item that can close it leads. Below level 65 (`ENDGAME_LEVEL`) grades say "endgame scale" and a short elemental resistance comes first.
- **Header:** a build's analysis has one header with "Change build", and the verdict and grades fit the first screen; on phones the working under each grade opens from a chevron. What to do about an over-cap resistance shows in Pro only when the Gear card leads with another item. The share-card image has its own grade stamp.
- **Tabs:** Defence and the Sheet open folded; Find in the Sheet opens the sections with a match. While PoB's engine runs, the Damage tab says "Calculating" and holds back the Full DPS advice. Status chips and the tabs' labels and figures are Inter in sentence case, and solid panels have no text halo.
- **Builds list:** each row shows the three grades, the main skill with its DPS and the largest hit survived. The figures are in `apps/web/src/data/buildFigures.ts`; `test/buildFigures.test.ts` works them out again with core and fails when they differ, so a data or PoB update may need them copied over. Essence Drain and Despair show no damage grade there, and the row says why; once opened, the browser calculator grades them from Dark Consequences.
- **Estimates:** each estimated row lists the modifier lines it left out (three, then "Show all"); the list says a line may not affect that skill. The code's own figures read "from your code". A code whose tree is not the data's (another declared version, or any unknown node id) gets no estimate and no immunity from a passive; its own figures stay. Stat attribution is still read, and counts only where it adds up to PoB's total.
- **Damage comparisons:** main-skill DPS is compared only when every effective calculation setting matches (enemy figures, custom modifiers, buffs, conditions, full PoB2 commit). The Item Builder matches a skill by group and name; a changed granted skill reads as removed (#277).
- **Compare:** opens on the biggest gap in one sentence, then ranked rows in two groups: what decides a fight, then where it comes from. A saved character has a plain table only, because its snapshot holds fewer figures.
- **Check a fix:** under Next 3 steps, each elemental resistance finding can be tracked (named characters only, one per character, key `…:fix-checks:v1`). The next import under the same name with a different code is read as closed, closer, unchanged, lower or unknown, with a warning when the largest hit fell. It never says which gear did it.
- **Back up saved characters:** at the foot of the page, an opt-in file of history and recents, codes included. Restoring only adds: nothing here is replaced, and rows past the limits are counted and left out. The progress export is separate and unchanged.

## Damage calculators

- **Browser calculator:** on, from the same PoB2 commit as the data. Phones (under 981 px with a touch pointer) start it on a tap; desktop starts it alone; iPhone and iPad are excluded.
- **Old PoB codes:** a code saved before PoB 0.27.0 gets its quest rewards added back before the engine runs, when its own totals show they count (core `pob/quest-rewards.ts`). It takes two exact matches and none against; anything less and the engine isn't run.
- **One owner for the browser worker** (`lib/pobEngineBrowser.ts`): requests for one code share a run, and cancelling one leaves the others'. A server answer must name the pinned PoB2 commit.
- **Never crits:** the Sheet leaves out the critical damage multiplier when the code says 0.
- **When it fails:** the line under the banner says the figures come from the code and the site's own estimates, with no raw error in that line.
- **Core is the fallback only.** It estimates trap attacks and shield attacks (Shield Wall, Shield Charge, Resonating Shield, Shield Throw). Poison Trap, Shield Wave and Magma Spray get none. "Against Frozen Enemies" counts only when the config says frozen.
- **Two weapons of one type** each get a pass, hits with both are counted, and the skill's own while-dual-wielding stats are read. Two of different types still read the main hand only: the data doesn't say which skills can use both. Gem levels that add to the attack time (30 skills, Leap Slam among them) are counted: `skill-levels.json` carries `additionalAttackTime` as a sixth level value and a `doubleHits` flag.
