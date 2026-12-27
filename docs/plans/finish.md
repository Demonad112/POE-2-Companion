# Finish the site

Agreed with Addy on 2026-12-27, after the live site and the records were checked. One batch, one branch, one PR. Addy starts each batch and merges. Numbers such as "item 1" are in [STATE.md](../../STATE.md).

| # | Batch | Done when |
|---|---|---|
| 2 | **Patch 1.0.1** (item 1) | The freshness check sees 1.0.x patches, the Atlas map shows the 1.0.1 text, and `CHECKED_GAME` is 1.0.1 with its hotfix |
| 3 | **Open PRs** | #174 is updated and merged. A trimmed card kit replaces #166, which is closed |
| 4 | **Character: major findings** | C1 to C6 in the [audit](audits/2026-12-26-character.md) are fixed |
| 5 | **Character: small findings** | C7 to C12, C14, C15, C17 and C18 are fixed |
| 6 | **Farm list** (item 5) | `/dashboard` lists the ten sourced strategies in order |
| 7 | **Old guide rows** (item 9) | No visible row rests only on 0.5.x |
| 8 | **Final pass** (item 13) | `f13-proposal.md` and the dead code are gone, and every live page has been checked on phone and desktop |

**Order:** 2 and 3 can run side by side. 4 comes before 5, because they change the same files. 6 and 7 can run beside those, but not beside each other if both change the same data file. 8 is last.

## Notes per batch

**2. Patch 1.0.1**
- `https://poe2db.tw/us/` links every `Version_<patch>` page in plain HTML, and `https://poe2db.tw/us/Version_1.0.1` lists "1.0.1 Hotfix" to "1.0.1 Hotfix 5" (read 2026-12-27). `newestPatch()` in `scripts/pob2/freshness.mjs` should already match those titles; prove it with a test.
- Armaments of Evil is now a choice of three effects, and On the Wind has a third option (brambles). Take the exact lines from poe2db for `packages/data/sources/atlas-tree-patches.json`.
- Leave Secrets of the Ancients as it is: 1.0.1 gave it a new effect and Hotfix 5 turned that off "temporarily".
- Read all of the 1.0.1 notes against the guide before moving `CHECKED_GAME`. This is PoE2DB's copy; try GGG's own page in Chromium first.

**3. Open PRs**
- #174 changes CI, so starting this batch is Addy's yes to that change. It conflicts with `main`. Move its `STATE.md` line to a `docs/state/` file.
- #166 is out of date: it says the site doesn't use the cards, but all 26 are live. Keep only the style rules, the prompts and the source art. Leave out the private artifact links, the preview page and the old build output. Start a new branch, because one of its commits has a session link.

**6. Farm list**
- Show `summary`, not `atlasSetup`: the setup texts still describe 0.5.5. The Expedition one also says Irradiated Tablets roll 2 extra map modifiers; the confirmed value is 1.
- The list needs its own switch. `FARM_PUBLIC` would bring the planner back too.
- `breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `forbidden-rites-ritual` and `azmerian-wisps` stay hidden.

**7. Old guide rows**
- The largest and least certain batch. Two PRs: roadmap and bosses first, then the rest.
- A row with no 1.0 source is hidden, and its id stays.

**8. Final pass**
- Dead code to confirm and remove: `components/character/StarChart.tsx`, `useItemBuilderPlans`, `TYPE_ORDER`.

## After the finish line

Farm planner values and old saved plans (items 4 and 17), Breach Hive charges (8), the Act 4 and 5 Blood Basin quests (10), spell, trap and shield damage in core (16), larger Beira and Oriana art, and the rest of [review-later](review-later.md).
