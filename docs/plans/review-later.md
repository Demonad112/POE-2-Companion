# Review later

What the [master plan](master-plan.md) leaves out on purpose. Nothing here blocks finishing the site. A number such as "STATE 8" is the item in [STATE.md](../../STATE.md). Batches add to this list when they find something out of scope.

## Needs a 1.0 source (left after batch 6)

Batch 6 searched on 2026-12-23. Only items with no 1.0 source are listed. Looked in: poe2db.tw, Path of Building at `fe64d19`, conquestcapped.com, maxroll.gg, ninthskygames.com, outputlag.com and the guides a web search returned. poe2wiki.net and mobalytics.gg answer 403 from cloud sessions.

1. **Atlas traps.** The effects match the tree data; no 1.0 page was found that says to avoid The Lost Architect, Uncommon Alliances, Light of the Draíocht, Armaments of Evil or Symbiotic Strongboxes. ConquestCapped says to take Bring Forth the Unseen and I know your childhood fears; both rows now say so. Addy decides whether they stay in the trap list. Brick search strings and `rx-multipliers` stay unverified.
2. **Breach Hive and Breach Tablet charges** after 1.0.0c (STATE 8).
3. **Still hidden:**
   - `step-build-strength-fork` (T11 or T15 split).
   - `m-ritual-tablets-during-bodach-parts`: ConquestCapped's Rite page says to save the best tablets for the last maps.
   - `delta-hall-spawns`, `delta-corrupted-nexus`, `delta-azmeri` (no Pandora's Box or Deadliest Hunt node in the 1.0 tree), `delta-rakiata` (1.0.0 limits the gem to empowered skills; the Arbiter advice is unsourced).
   - Trial of Chaos: 17 new Soul Cores and the 40% conversion. Trials' area-level bonuses.
   - Essence rules: a full side always loses a mod on that side; Vaal Orb on essence crystals.
   - Juiced-loop waystone omen tip: ConquestCapped says the Chaotic Ritual omens can't be obtained.
   - Four Checklist tips, taken off on 2026-12-24 because only the web digest says them. Put each back as a tip on its step in `roadmap.ts` if a 1.0 source agrees:
     - `step-precursor-tower`: save the guaranteed Barya node until you can run it with a T9+ Waystone, so its key is high enough for the 4th Ascendancy.
     - `step-enigma-chambers`: claim the fragment in the chamber before you portal out.
     - `step-kill-divinity`: unequip Rakiata's Flow on Fire or Tri-Elemental (Trinity) builds, because it turns the boss's Fire Vulnerability into Fire Resistance (same claim as `delta-rakiata`). It showed in Basic too (`coreTips`).
     - `step-chain-ritual`: no Ritual tablets during the 5 body-part maps, because they may interfere with the quest drop (same claim as `m-ritual-tablets-during-bodach-parts`). It showed in Basic too.
   - The Rakiata and Ritual tablet claims are also in the boss notes in `bosses.ts`, which only show with Farm. Source or remove them before Farm returns.
   - "About 2 points per Precursor Tower": ConquestCapped says wall towers give core points and the tooltip shows how many.
4. **The four Blood Basin quests** (STATE 10): guides still only guess the zone.
5. **Guide rows written for 0.5.x** (STATE 9): not re-read row by row.
6. **Farm values** (STATE 4): `t-exp-remnant`, `t-ovs-boss-mod`, `t-ovs-hunted`, `t-item-quantity`, `t-exp-artifact`, `t-exp-remnant-effect`, `t-del-progress` are not on poe2db's 1.0 tablet pages. 1.0 Waystone modifiers are different mods (hybrids with more Rarity or Pack size), so the planner needs a rebuild, not new values.
7. **Expedition Atlas points** for bosses other than The Aberration. Its 6 rests on the two guides in `bosses.ts`; ConquestCapped's pinnacle page gives no number.
8. **Trial of the Sekhemas and Conquerors Castle** strategy details (Farm is hidden).
9. **Console realm** on a trade link (needs Addy's Xbox).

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
- The full phone audit, plus keyboard focus order, and the calculator's timeout and out-of-memory handling. None of these were tested.

**Cut from the earlier plan.** Details: `git show f80d860:docs/plans/master-plan.md`.

- Example build freezes for up to 645 ms on a slowed CPU (target was 300 ms).
- Offline cache stores a 39 KB file nobody uses on each release, and `/icons/*` has no one-day cache rule.
- JS budget counts the `noModule` file, and budgets sit above the real sizes.
- Short-link tests don't run in CI, because the build there has no `NEXT_PUBLIC_SHARE_API_BASE`.
- Dead code: `StarChart.tsx`, `useItemBuilderPlans`, `TYPE_ORDER`.
- Farm list at `/dashboard`: the ten sourced strategies, ranked.
- Farm planner data: five tablet modifiers become prefixes, `t-exp-remnant` becomes a 30–40% chance, two modifiers exist only on unique tablets, old Waystone modifiers go.

## UI batch: what is left

The batch did audit items 9–17, the Android name, landscape and large-text fixes, Atlas name overlap and a desktop pass. Left:

- **"This page fell over" right after a deploy** (seen once on 2026-12-23): a page whose script or stylesheet chunk fails to load now reloads itself once (`lib/chunkReload.ts`). The cause, an open page asking for files the new deploy replaced, is likely but was never reproduced on the live site.
- **Checklist and Atlas block on a slow CPU** (audit, about 780 and 540 ms). Rendering closed phases only when opened would break step links, search and find-in-page without more work.
- **Manifest screenshots** for Android's richer install prompt.
- **Settings live in two places** (the header menu and the footer). Moving them removes the footer's Settings column, so it needs Addy's yes.
- **Not seen at 390 px by eye:** agents' browser stops at 500 px; CI covers 390 px.
- **Item 13 done differently:** the character tabs stay wrapped, in even columns, because of the 2026-12-22 decision in TASTE.md (no sideways scrolling).

## Needs Addy's yes to remove or reword (batch 5 left them)

- "Guide in progress" on three Builds cards (the creators' own guides).
- How it works keeps a "Farm planner (1.0.0c rules, not in use)" archive; in Basic its heading has nothing under it.
- The Sheet still shows "Critical damage multiplier 0 ×" for a build that never crits (the code's own figure).

## Found during the batches

- (Batch 6) The 1.0 tree has a Royal Lenience node and a Temple biome node that guides say to skip; neither is in the trap list.
- (Batch 4) Saved data that parses but has one part in the wrong shape still loses that part with no copy (`salvage` in `lib/storage.ts`). Only data that can't be read at all is copied to `<key>:unreadable`.
- (Batch 2) Not checked on a real phone: the stuck Link card on `/trade` with the on-screen keyboard up, and the safe area on iPhone.
- (Batch 3) A pre-0.27.0 code is only judged when two checked stats match one way and none the other. With a single such stat, or only charm, flask or threshold choices picked, the engine isn't run on it.
- (Batch 3) The data doesn't tie the two +30 Spirit quest nodes to their acts, so either may be added for either reward. Totals are the same.
- (Batch 5) The header menu button measured 41 px tall in its 44 px box at 390 px; what overlaps it wasn't found.
- (Batch 5) Back closes menus through `CloseWatcher`; a browser without it still leaves the page. Not tried on a real Android phone.
