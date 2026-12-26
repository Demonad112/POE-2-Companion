# STATE

The one status file: what is live, what is open, what is settled, what is done. Verified against git, the code, CI and the live site at `main` @ `f80d860` (#144) on 2026-12-22. Update it in every PR, before merge.

Finished plans are deleted, not archived here: git history has them (`git log --diff-filter=D -- docs/plans`).

## Now

- **Site:** https://poe2-companion.demonad.workers.dev, Cloudflare Workers Builds from `main`. Bindings, limits and gotchas: [Cloudflare runbook](docs/runbooks/cloudflare.md).
- **Data:** PoB2 `0.28.0` (`e149e23`), game `1.0.1`, tree `1_0`, extracted 2026-12-24. Guide content checked against 1.0.0c hotfix 5 on 2026-12-19; `CHECKED_GAME` stays there until someone reads GGG's 1.0.1 notes.
- **Browser calculator:** on, `pob-calc-v0.28.0-1` (`e149e23`), the same PoB2 commit as the data. Phones (under 981 px with a touch pointer) start it on a tap; desktop starts it alone; iPhone and iPad are excluded. How to move both: [PoB upgrade](docs/runbooks/pob-upgrade.md).
- **Old PoB codes:** a code saved before PoB 0.27.0 gets its quest rewards added back before the engine runs, when its own totals show they count (core `pob/quest-rewards.ts`). It takes two exact matches and none against; anything less and the engine isn't run.
- **Off on purpose:** Farm (`FARM_PUBLIC = false`), poe.ninja import (`NINJA_IMPORT_BLOCKED = true`), and the Start here and Builds pages (`START_PUBLIC` / `BUILDS_PUBLIC` = false in `lib/pageAvailability.ts`; `public/_redirects` sends `/start` to Campaign and `/builds` to Character's builds). To bring a page back, flip its flag and delete its redirect rows.
- **GitHub:** no open issues. #136 (Tonight card on Home) was closed on 2026-12-22; its branch `claude/tonight-card` is still there. CI passed on #132 to #135 and #138 to #143. The last freshness run (2026-12-21, `65fe86c`) is green, but see item 1.

- **Character page audit (2026-12-24):** fixes for its 8 major issues are merged (#157) and were looked at on the live site; the over-reserved spirit message wasn't seen there, a core test covers it. The 13 minor and 5 polish findings are untouched.

- **Simpler site (settled 2026-12-24):** four batches in [docs/plans/simpler-site](docs/plans/simpler-site/README.md), merged in order. Batch 1 is #162: the Character page has My Character, Builds and Compare tabs. Batch 2 is #163: it hides Start here and Builds. Batch 4 (`claude/awesome-bohr-c0z4j7`): the companion follows Campaign and Checklist, the footer links to the backup box and the reset dialog offers it first. Batch 3 is #175: Methodology and What's new are one About the data page.

- **Campaign page cards (2026-12-26):** Campaign opens with the Reliquary share card (counts, four totals, Copy build summary), its 26 permanent rewards are card rows, and the full reward totals fold under the card. Glossary links in the guide text load after the page, to stay inside its JS budget.

- **Campaign Reliquary, page (2026-12-26):** `/reliquary/` is built for a phone beside the game. The next card is on top with one Claim button; below it, act tabs open a binder page of that act's cards, a bar calls out a card left behind in an earlier act, and claimed cards land in a fan of the newest 10. Tapping any card opens it with how to get it, its bonus picks and its claim. Totals, claiming a whole act and Start over are in See totals (totals are on the page from 981 px). Finishing an act shows its window. The rules (current act, next, missed) are in `lib/reliquaryBinder.ts`. It is in More, and Campaign is the current tab there. Claimed cards are the same ticks as Campaign.

- **Campaign Reliquary, Home (2026-12-26):** Home shows the newest lit cards, the count and the four totals under the Next line. The hand loads after the page (`ReliquaryPeekHand`), which keeps Home inside its JS budget. One test ticks on Campaign and on the Reliquary and checks all three pages (`e2e/reliquary-sync.spec.ts`).

- **About the data (2026-12-26):** `/methodology/` shows data status, the 3 newest changelog entries, how the numbers work, then older changes in a closed fold. The old changelog page is gone; `public/_redirects` sends it here.

## Open work, in priority order

**Next:** all five batches of the [master plan](docs/plans/master-plan.md) and batch 6 (sources) are merged. Before the site is finished: the Discord card check (My steps 6). The UI batch (phone audit items 9–17, Android and a desktop pass) is merged; what it left is under "UI batch" in [review-later](docs/plans/review-later.md).

"Goes to" names the master plan batch that covers the item, **Later**, which means [review-later.md](docs/plans/review-later.md), or **Here**, when this table is the only record. Numbers stay the same when an item closes, so 2, 3, 6, 7, 11, 12, 19 and 20 are gone: 2 is done (batch 3), 3, 6 and 7 are done (#134), 19 and 20 were checked on the live site on 2026-12-24, 11 and 12 are under Dropped.

| # | Priority | Goes to | Item | Where | Done when |
|---|---|---|---|---|---|
| **1** | High | Later | **Freshness check cannot see 1.0 patches.** It reads GGG's "Early Access Patch Notes" forum, whose newest numbered patch is 0.5.5h. Since C2 it warns "can't see 1.0 patches, check by hand" and the run summary no longer says "current", but 1.0.1 was spotted by hand. The 2026-12-24 research says PoE2DB has a page per patch (`https://poe2db.tw/Version_1.0.1`) a script can read; not tried yet. | `scripts/pob2/freshness.mjs` (`PATCH_NOTES_URL`) and its test | It reads where GGG posts 1.0.x notes |
| 4 | High | Later | **Farm values.** 41 of the 48 tablet modifiers are confirmed for 1.0 (#133, batch 6). Still 0.5.5 rolls: `t-exp-remnant`, `t-ovs-boss-mod`, `t-ovs-hunted`, `t-item-quantity`, `t-exp-artifact`, `t-exp-remnant-effect`, `t-del-progress`, and all 15 Waystone modifiers (1.0 has different Waystone mods). "Tier 16 by corruption, area level = tier + 64" is also unverified. The 6 / 10 Waystone modifier limit and Expedition stacking are confirmed. | `apps/web/src/data/farm/tablets-1.0.json` | Each value has a 1.0 source, or is removed |
| 5 | High | Later | **Bring Farm back.** Farm stays hidden; `/dashboard` is a short endgame page since batch 1. Ten strategies are sourced and could be a ranked list; the planner waits for item 4. The Expedition strategy text still says Irradiated Tablets roll 2 extra map modifiers; the confirmed value is 1 (`t-extra-modifiers`), so fix that line first. Four strategies have no 1.0 source and stay out (`breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `forbidden-rites-ritual`, `azmerian-wisps`). The old "Div/hr" returns are gone (#133). | `lib/farmAvailability.ts`, `data/strategies.ts`, `public/manifest.webmanifest`, `components/farm/*`, 6 e2e specs (all in `apps/web`) | The list is live. Planner: flag is true, install shortcut is back, the skipped Farm tests pass (31 `test()` blocks), Quick Picks and the map select are checked |
| 8 | Medium | Later | **Does a Breach Hive still waste Breach Tablet charges?** GGG's 1.0.0c note doesn't say. Expedition does still award Atlas points: 6 per Aberration kill, with no number for the other bosses. | `apps/web/src/data/trapNodes.ts:23`, `endgameUpdate.ts`, `bosses.ts:81` | Confirmed or removed |
| 9 | Medium | Later | **Guide rows still sourced from 0.5.x.** The site labels them; nobody has re-read them for 1.0, apart from the rows the 2026-12-24 research corrected. Bosses, roadmap, mechanics, benchmarks, biomes, currency milestones and common mistakes. Batch 6 confirmed the Trial of Chaos modifiers and wagers, the essences and three tier rows. | `apps/web/src/data/*.ts` rows using the 0.5 helpers in `sourceMeta.ts` | Re-sourced on 1.0, or retired |
| 10 | Low | Later | **Campaign rows still hidden:** the Act 4 and Act 5 Blood Basin quests. Act 4 has two answers (Ichor of Isolation, Solitary Confinement); Act 5 has only a guess. The Act 6 route has its second source (#134). | `leagueQuests.ts` | Second source or a live run agrees |
| 13 | Low | Later | **Two code comments still point at `f13-proposal.md`.** Its sources have to move to `sourceMeta.ts` before it can go. "finish-1-0" stays in `monster-map-levels.json` on purpose, because the data build reads that file. | `startClasses.ts`, `sourceMeta.ts` (both in `apps/web/src/data`) | The file and both comments are gone |
| 14 | Low | My steps 3 | **Launch-week daily caps are still on.** The config says to lower `SHARE_DAILY_CAP` from 15000 to 5000 once launch traffic settles. | `apps/web/wrangler.jsonc` (`vars`) | Lowered, or kept on purpose |
| 15 | Low | Batch 5, My steps 6 | **Checks never confirmed live:** share-link preview tags (#89), and the link-import cache hit (runbook §3, uses production traffic). The project skills and `scripts/cloud/setup.sh` were seen working in a new cloud session on 2026-12-22. | Live site | Each seen working once |
| 16 | Later | Later, no research needed | **Spell, trap and shield damage in core.** No 1.0 reference build meets the 25% bar: spells and granted skills get no estimate, Fire Trap and Shield Wall read 96% low. 292 of 628 supports have a stat core can't read. The calculator covers this; core is the fallback. | `packages/core/src/offence`, gaps listed in `test/offence-accuracy.test.ts` | Main skill within 25% of PoB, bar not loosened |
| 17 | Low | Later | **Saved farm plans keep old rolls.** A plan that uses one of the 12 modifiers whose values changed in #133 is called out of range until the player edits it. Hidden with the planner. | `apps/web/src/lib/farm/` | A plan saved before #133 loads without a false error |

Ideas not planned: add Trial of the Sekhemas and Conquerors Castle & Treasury to Farm (sources in [f13-proposal](docs/plans/f13-proposal.md)).

- **1.0.1 Atlas node text.** Armaments of Evil, On the Wind and Secrets of the Ancients still show their 1.0 text on the map. `atlas-tree-patches.json` needs the exact lines from the 1.0.1 notes.

## Blockers

- **Sources (1, 4, 8, 9, 10):** answered on 2026-12-24; the result per question is in [research-1-0](docs/plans/research-1-0.md). `poe2db.tw` answered from cloud sessions on 2026-12-23, including its tablet, essence, Ultimatum and Atlas passive pages. What batch 6 did not find is listed in [review-later](docs/plans/review-later.md). GGG's pages need a real browser: a plain fetch gets only a JavaScript shell. What is still missing is a page that states the fact.
- **Cloud session limits:** `gh pr` and `gh issue` get a 403 (use `gh api`). Tag pushes and branch deletes were refused in earlier sessions. Playwright's Chromium did run in a planning session on 2026-12-22, so try it before assuming e2e runs only in CI.

## My steps (Addy)

1. **Hosts:** nothing to do for the planned batches. `poe2db.tw`, `pathofexile2.com`, `maxroll.gg` and `pobb.in` are open. On 2026-12-22 `www.poe2wiki.net` and `mobalytics.gg` answered a plain fetch with 403.
2. **Workers Builds variables:** make sure `NEXT_PUBLIC_LIVE_PATCH` and `NEXT_PUBLIC_LEAGUES` are unset for Production and Previews. If `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` was set for Production, unset it once the 0.28.0 update is live: the data is on 1.0.1. Leave `NEXT_PUBLIC_NINJA_PROXY_BASE` alone. Production looked right from outside on 1.0.0 data (patch 1.0.0, current leagues, no outdated banner); Previews were not checked.
3. **Daily caps (item 14):** say whether launch traffic has settled.
4. **In game:** the loot filter menu path on `/start`. The site covers phone and desktop browsers only, so the Xbox check is dropped (2026-12-24).
5. **Delete leftover branches** when you like; none has work `main` needs: `claude/constellation-6a4ea0` (replaced by #45), `claude/eloquent-shannon-83ysk9` (merged as #87), `claude/preview-smoke-test` (throwaway), `dependabot/weekly-8a7fb94cf5` (replaced by #88), `gemini/fix-101-102-blockers` (replaced by #104), `claude/tonight-card` (closed as #136), `claude/exciting-cray-yz1gq1` (#145, replaced by the master plan).
6. **Share-link preview (item 15):** paste https://poe2-companion.demonad.workers.dev/character/K4tEPcZzs5T (the example character) into Discord once and check that the card shows. This is the one step of batch 5 left.
7. **Delete the empty release** `pob-calc-v0.28.0` and its tag when you like. Its name lacks the `-N` the release build needs, so it holds no files. The real one is `pob-calc-v0.28.0-1`.

## Settled, don't reopen without new evidence

**Game facts**
- Halls of the Dead tattoos are permanent (in-game check, Dec 16; one guide disagrees). Venom Draught and Shark Fin picks can be changed (#119).
- Doryani's Act 6 reward counts, for 24 weapon set points in total. Arbiter kills give 3 Atlas points each; two guides agree and GGG gives no number (#119).
- Lumerius is the Act 5 boss and The Beast ends Act 6. poe2db puts Lumerius in Square of the Saviour, Act 5, area level 60 (#134).
- Two PoB 0.27.0 changes are accepted as shipped: three Monk skills leave Full DPS, Lich Despair DPS rises 12% (#127). The third, Pure Brutality losing its 30% more Physical, was a PoB bug that 0.28.0 fixed.
- PoB 0.28.0 has three bugs, accepted as shipped because `vendor/pob2` is never edited. Re-check them at the next pin:
  - Charged Staff adds no damage to quarterstaff attacks (the reference Monk loses 13%): `Data/Skills/act_int.lua:3324,3327` ask for `ModFlag.Staff`, now caster staves only. Core still counts it, as the gem's text says.
  - Thunderstorm's DPS reads 1000 times too low: `Data/SkillStatMap.lua:40` lacks `div = 1000`.
  - Fortifying Cry shows no figures: its new `weaponTypes = { Targe }` is checked against the main-hand weapon (`Modules/CalcActiveSkill.lua:559`), which is never a shield. Shield Wall is unaffected; the other shield skills with such a list weren't checked.

**Product**
- Batch 6 bar for a hidden row: game data or GGG confirms the effect, and advice needs one 1.0 guide that agrees. A contradicted row takes the source's figure.
- Unfinished content is hidden, not labelled: guide rows that aren't `confirmed` don't show. One exception: Atlas traps and search strings stay, without their "Unverified" labels, although 6 of 8 traps and 4 of 7 strings rest on one weak source (Addy, 2026-12-22). Armaments of Evil left the list because 1.0.1 reworked it.
- The 2026-12-24 research is used without opening its pages (Addy). Those rows use `research10Source`, whose note says so.
- `/dashboard` is a short endgame page with buttons to the Checklist and Atlas, out of search engines, while Farm is hidden (Addy, 2026-12-22).
- No usage tracking (Addy, 2026-12-22).
- Browser (e2e) tests run in GitHub checks. Coding agents run them only when the owner asks (2026-12-22).
- Core TypeScript stays the calculator; the browser PoB engine is the answer key. Port a PoB mechanic into core only when a core calculation uses it.
- PoB2 (MIT) at the pinned commit is the only source for game mechanics. No RePoE, and no GPL code (`poe2brain`).
- poe.ninja URL import stays off while its Cloudflare challenge blocks it. Its small unused code stays.
- Saved IDs stay stable for progress, quests, Atlas and Character, including `RETIRED_ATLAS_CLUSTER_IDS`.
- Campaign level targets stay empty. Guide copy has Basic and Pro; Character analysis results do not.
- Share previews show the character name, class, ascendancy, level and main skill, never the account (#94).
- The owner's five 1.0 snapshots (`data/starterBuilds.ts`) open in Character's Builds and Compare tabs. The hidden `/builds` page still uses them too. The example character is one of them, Detonate Dead. Best in slot stays empty until there is evidence. 21 life-regen mods stay in `unresolvedStatIds`.
- Gilded Atlas v2: live sky and astrolabe on every page, `starmap.svg` only in the Home hero and character banner, no fake data. One main breakpoint, 980px, in range syntax.
- TypeScript stays on 5.9.x until typescript-eslint supports 7; `@types/node` stays on 22.x to match Node.
- Simpler site (Addy, 2026-12-24; plan in [simpler-site](docs/plans/simpler-site/README.md)): Start here and Builds are hidden, not deleted. The header is five plain links for everyone, whatever `playerStage` is saved. Home's Next line follows Campaign while only Campaign steps are ticked (`lib/nextStep.ts`). The status list is on About the data only.

**Dropped**
- Web audit: preloading Cinzel, raising 11px text to 12px, retuning `--dmg-*` colours, moving the CSP into the header, more rate limits on `/api/pob-link` (it has them), removing `'wasm-unsafe-eval'` (the calculator needs it).
- Unspecced ideas: progress QR sync, snapshot diff, boss matrix, compact toggle, `share_target` callout.
- Blazing Critical auto-config (old item 11: helps very few builds) and creator PoB codes (old item 12: the six guide pages publish none).
- Duelist and Shadow constellation art; matching 0.5 legacy rolls; porting block, ailment, leech, radius and Decay maths to core.
- From the pob-redux review (MIT, `a2f6b33`): a patch queue on top of the PoB pin, and a corpus of thousands of real builds. Re-pin on PoB releases instead.

## Done

Labels in brackets are the ones code comments and tests use.

| Batch | PRs | What it did |
|---|---|---|
| Launch base | #1–#25 | Site import, Cloudflare Worker with short links, D1, KV and Previews, `/start`, Campaign, starter builds, 1.0 readiness |
| Character phases A–F | #26–#33 | Verdict plate, Damage tab, Defence headline, calmer loading states |
| Repo and Claude setup | #34–#44 | `AGENTS.md` split, hooks (later removed), audit and CSP fixes |
| Constellation, item builder | #45–#47 | Health checks as stars, share card, Next step and Best item plans |
| PoB 0.26.0 upgrade [Batches 0–2] | #49–#54, #73 | Extractor and calculator moved into this repo, data on 1.0 |
| Gilded Atlas v2 | #55–#61 | Site-wide redesign; rules in `apps/web/DESIGN.md` and `TASTE.md` |
| 1.0 content | #62–#69 | New league, campaign rewards and routes, 1.0 primer, Atlas points, `poe2-ui` plugin |
| Web audit [A–F13] | #70–#80, #84, #89, #94, #95 | Patch labels, status rows, JS budget, WCAG scans, example character, share previews, `/builds` re-rank |
| Finish 1.0 [finish-1-0 PR 1–7] | #81, #83, #85–#88, #92, #93, #96–#99 | Dependency updates, Soul Core limits, PoB's global stat map, 1.0 oracles (PR 5: known estimate gaps, item 16), Guard and Inevitable crits, monster tables |
| Batch G [G1–G3, F13] | #100–#102, #104, #105 | 1.0 Atlas tree, trade stats refetch, starter ranks and farm tiers |
| Basic/Pro | #106, #109 | Site-wide detail switch, then Start, Campaign, Builds and Trade |
| Farm hold and rules [N4] | #107, #126 | Farm hidden; 1.0.0c tablet rules in, values followed in #133 |
| 1.0 progression and release | #108, #110, #111 | Atlas and Checklist progression, release status and changelog, starter guides split from snapshots |
| Atlas 1.0.0c refresh | #112 | Desert Adept, through `packages/data/sources/atlas-tree-patches.json` |
| Campaign evidence [B3] | #113, #119 | Only confirmed rewards counted; disputed facts settled |
| Methodology, polish [B4, B7] | #114, #115 | Methodology rewritten for 1.0; reduced motion and mobile fixes |
| Character compare [B5, B6] | #116–#118, #120 | Overcap advice, Reference slot, Compare Both, Analyze in Character on 5 snapshots |
| Phone layout | #121–#123 | New tab bar; Atlas opens on a list |
| 1.0.0c and freshness | #124, #125 | Daily stale-data check; 1.0.0c endgame copy |
| PoB 0.27.0 | #127, #129 | Data, oracles and calculator on 0.27.0 |
| PoB 0.28.0 | #164, `claude/pin-pob-calc-0-28-0` | Data, oracles and calculator on 0.28.0 (patch 1.0.1), renamed shield and quarterstaff types handled and tested |
| Claude settings | #128, #130 | Settings file repaired, `code-reviewer` agent added (removed later at the owner's request), UI skills moved to `.claude/skills/` |
| No session links | `claude/no-session-links` | Claude Code no longer adds a session link to commits and PRs (`attribution.sessionUrl` in `.claude/settings.json`); the Co-Authored-By line stays |
| One status file | #131 | `STATE.md` rewritten, finished plans removed |
| Duet content tasks [D1–D7] | #132–#135 | Class facts, Act 6 route, ended-league text, 1.0 tablet values, PoB runbook moved, master plan added, What's new |
| Phone layout, advice first [C1] | #139, #141 | Next step under the grades, first ticks near the top, calculator on tap with a status per character slot, 44 px notice buttons, stat names in the yellow note, links land under the header |
| True logic [C2] | #140 | Damage grade edges match the rubric, "not graded" with Retry when data fails to load, data and checked patch labels, one named Atlas count, freshness can't pass on an old source |
| Rules and cloud setup | #142 | Project rules checked against the code, package rules moved beside their packages, cloud setup script, project skills cut from 7 to 3 |
| Finish plan | #146 | Master plan replaced by batches 1 to 5, `review-later.md` added, two decisions recorded |
| Batch 6: 1.0 sources | #154 | Essence crafting and Trial of Chaos back on the Checklist with 1.0 figures, search limit 250, Ritual notables, Delirium and Trial reward rows, tier table and five tablet values confirmed; the rest listed in review-later |
| Batch 1: hide unfinished content | #147 | Rows that aren't `confirmed` are hidden (`lib/visibleRows.ts`), traps and search strings excepted; three Checklist sections and the on-hold wording removed; `/dashboard` is a short endgame page |
| Batch 2: phone layout at 390 px | #148 | Builds filters behind one button with an active count, Character and Atlas tabs on two rows, the Trade link card stuck above the tab bar; desktop unchanged |
| Batch 3: old PoB codes | #150 | Quest rewards of pre-0.27.0 codes restored for the engine, decided by exact fit with the code's totals; choice effect ids exported from PoB; `Buffer` fallbacks removed |
| Batch 5: final phone review | #152 | Phone faults fixed: ×0 crit damage, developer text moved to Advanced, "Partial" only where something is missing, checklist toggle and bar, trade list cover, config choices, Home motto, Android Back closes menus, magic and Exceptional bases open in the item builder, a gear line that denied wasted lines. Discord card check is still Addy's |
| Batch 4: saving and speed | #149 | One warning when a save is refused, unreadable data copied to `<key>:unreadable` before it is replaced, "Copy link" says when a short link fails, nav, menu, footer and Home links don't prefetch, star map preloaded on Home, Trade intro and labels in the static HTML. On a slowed phone, deployed preview against the live site: Home largest paint went from 2.3 to 1.3 s (about 400 kB downloaded) and Trade from 4.4 to 1.2 s |
| UI batch | #155, follow-up | Phone audit items 9–17 and a desktop pass: one expandable engine notice on Character, compact page headers, short site name on phones, even character tabs, short Home cards, build notes said once, essence table stacks, Atlas names no longer overlap, checklist phases wrap on desktop. Left: [review-later](docs/plans/review-later.md) "UI batch" |
| Character page audit | #157, #158 | The 8 major issues fixed, real buttons |
| 1.0 research | `claude/apply-1-0-research` | 1.0.1 panel, corrected quest tiers, readiness target, Ritual tablet and T11 advice, Armaments of Evil off the trap list, Act 2 and 3 Blood Basins, Nexus retry and Barya tip back |
| Unsourced tips and small fixes | #160 | Four Checklist tips with no 1.0 source hidden, the tablet cap names Divine Power, the Jiquani's Thesis change can show, one reload when a chunk is missing after a deploy |
| Simpler site 1: Character | #162 | Five listed builds open and compare inside Character, always-open Compare tab for builds and saved characters (it replaces the Progress comparison), builds keep their listed names, an unnamed character is "Your character", the example is the level 90 Oracle |
| Simpler site 2: hide pages | #163 | Start here and Builds hidden with redirects, one plain header, new phone tabs, Campaign and Checklist cards on Home, one next-step rule, Campaign links open the right act. `ChosenBuild` is unused until Builds returns |
| Campaign Reliquary 1: cards | #167 | 26 stained-glass reward cards, the fan, totals and saved bonus picks (`components/reliquary`, `hooks/useReliquary.ts`) |
| Campaign Reliquary binder | `claude/reliquary-binder` | Reliquary page rebuilt for phones: next card, act tabs, missed-card bar, card sheet with picks, act window; the filter deck and inspector are gone |
| Claude Code helpers | `claude/modest-euler-rynrr6` | Report-only agents (`.claude/agents/`; `preflight-runner` later dropped as it added little over the script), a Stop hook for typecheck and lint, and `scripts/preflight.sh`; when to use each is in `AGENTS.md` |
| Simpler site 4: companion, backup, reset | `claude/awesome-bohr-c0z4j7` | The companion names the next Campaign or Checklist step and has a Campaign page line, "Back up progress" in the footer goes to the box on Checklist, the box says saved characters are not in the file, the reset dialog names what it deletes and offers "Back up first" |

Closed without merging: #48, #82, #103, #145 and #151 (each replaced), #136 (dropped). See My steps 5.
