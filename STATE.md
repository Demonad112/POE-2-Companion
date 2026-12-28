# STATE

The one status file: what is live, what is open, what is settled, what is done. Folded up to #208 on 2026-12-28. Last full check against git, CI and the live site at `main` @ `f626f8f` (#189) on 2026-12-27: the nine public pages at 390 and 1440 px (on `c400c6e`; #189 changes nothing visible) and the redirects. Not checked: card claiming, the Atlas map on a phone, analysing a code. Items 4, 8, 10, 16 and 17 were not re-checked. PRs don't edit it: they add a file in [docs/state](docs/state/README.md), folded in here later. Read both.

Finished plans are deleted, not archived here: git history has them (`git log --diff-filter=D -- docs/plans`).

## Now

- **Site:** https://poe2-companion.demonad.workers.dev, Cloudflare Workers Builds from `main`. Bindings, limits and gotchas: [Cloudflare runbook](docs/runbooks/cloudflare.md).
- **Data:** PoB2 `0.28.0` (`e149e23`), game `1.0.1`, tree `1_0`, extracted 2026-12-24. Guide content checked against 1.0.1 Hotfix 5 on 2026-12-27 (`CHECKED_GAME`). The freshness check reads PoE2DB (home page, newest `Version_*` page, newest hotfix).
- **Browser calculator:** on, `pob-calc-v0.28.0-1` (`e149e23`), the same PoB2 commit as the data. Phones (under 981 px with a touch pointer) start it on a tap; desktop starts it alone; iPhone and iPad are excluded. How to move both: [PoB upgrade](docs/runbooks/pob-upgrade.md).
- **Old PoB codes:** a code saved before PoB 0.27.0 gets its quest rewards added back before the engine runs, when its own totals show they count (core `pob/quest-rewards.ts`). It takes two exact matches and none against; anything less and the engine isn't run.
- **Farm:** `/dashboard` lists the ten sourced strategies in rank order (`FARM_LIST_PUBLIC` in `lib/farmAvailability.ts`). It is in the phone More sheet, footer, search and sitemap; the header keeps its five links.
- **Off on purpose:** the Farm planner, Quick Picks, bosses and meta builds (`FARM_PUBLIC = false`), poe.ninja import (`NINJA_IMPORT_BLOCKED = true`), and the Start here and Builds pages (`START_PUBLIC` / `BUILDS_PUBLIC` = false in `lib/pageAvailability.ts`; `public/_redirects` sends `/start` to Campaign and `/builds` to Character's builds). To bring a page back, flip its flag and delete its redirect rows.
- **GitHub:** `ci-gate` is a required check on `main`. The last freshness run (2026-12-27, on #187) was green. No PRs were open after #208. Workers Builds skips pushes that change only `*.md` or `docs/*`, so a docs-only merge has no build check and the site stays on the last code deploy. A preview build that fails within seconds of a merge was cancelled because its branch was deleted.
- **Worker limits and logs:** daily caps are 5,000 shares, 10,000 error reports and 5,000 link reads, sized so all three maxed fit the free plan (#184). Workers Logs keep only the Worker's own lines, so request paths and IPs aren't stored.
- **What is next:** Home, Campaign, the Reliquary and the companion share one rule, `lib/campaignNext.ts`: the first open card in the act the player is in. Open steps from earlier acts are "missed", and a bench never holds an act back.
- **Home:** a short hero, then the next step with its card, reason and one gold button. A player with nothing ticked starts on the first Campaign card. The patch line is at the foot.
- **Campaign:** a gold route line through the six acts. It counts 28 reward steps (26 permanent rewards and 2 benches); the zone routes of Acts 5 and 6 are folded and count nowhere. It opens on the act of the next reward. Claiming an act's last reward doesn't move the page on, so the claim can be taken back.
- **Reliquary:** an open book at `/reliquary/`, under More with Campaign as the current tab. Campaign ticks and Reliquary claims are the same data (`e2e/reliquary-sync.spec.ts`). A reward with a bonus pick asks for it before it can be claimed. "Edit claimed cards" is under the totals.
- **Character:** every tab gives the same first fix, ordered in core (`rankReplacements`, `rankImprovements`). While a resistance is short, an item that can close it leads. Below level 65 (`ENDGAME_LEVEL`) grades say "endgame scale" and a short elemental resistance comes first. A build's analysis has one header with "Change build", and the verdict and grades fit the first screen; on phones the working under each grade opens from a chevron. What to do about an over-cap resistance shows in Pro only when the Gear card leads with another item. The share-card image has its own grade stamp.
- **Builds list:** each row shows the three grades, the main skill with its DPS and the largest hit survived. The figures are in `apps/web/src/data/buildFigures.ts`; `test/buildFigures.test.ts` works them out again with core and fails when they differ, so a data or PoB update may need them copied over. Essence Drain and Despair show no damage grade there, and the row says why; once opened, the browser calculator grades them from Dark Consequences.
- **Character tabs:** Defence and the Sheet open folded; Find in the Sheet opens the sections with a match. While PoB's engine runs, the Damage tab says "Calculating" and holds back the Full DPS advice. Status chips and the tabs' labels and figures are Inter in sentence case, and solid panels have no text halo.
- **Narrow phones:** in compact mode under 480 px the companion sits under the header at the right. Under 360 px the card dialog's button labels wrap.
- **Compare:** opens on the biggest gap in one sentence, then ranked rows in two groups: what decides a fight, then where it comes from. A saved character has a plain table only, because its snapshot holds fewer figures.
- **Core damage (fallback only):** core estimates trap attacks and shield attacks (Shield Wall, Shield Charge, Resonating Shield, Shield Throw). Poison Trap, Shield Wave and Magma Spray get none. "Against Frozen Enemies" counts only when the config says frozen.
- **JS budget:** Campaign glossary links and the Home card hand (`ReliquaryRowHand`) load after the page to stay inside it.
- **About the data:** `/methodology/` holds data status and the changelog; `public/_redirects` sends the old changelog page there.

## Open work, in priority order

**Next:** item 22 (core damage gaps). Item 4 ranks higher but waits for 1.0 sources, and item 16 phase 3 waits for Addy.

"Goes to" is **Later** ([review-later.md](docs/plans/review-later.md)) or a step under My steps. Item numbers are never reused.

| # | Priority | Goes to | Item | Where | Done when |
|---|---|---|---|---|---|
| 4 | High | Later | **Farm values.** 41 of the 48 tablet modifiers are confirmed for 1.0 (#133, batch 6). Still 0.5.5 rolls: `t-exp-remnant`, `t-ovs-boss-mod`, `t-ovs-hunted`, `t-item-quantity`, `t-exp-artifact`, `t-exp-remnant-effect`, `t-del-progress`, and all 15 Waystone modifiers (1.0 has different Waystone mods). "Tier 16 by corruption, area level = tier + 64" is also unverified. The 6 / 10 Waystone modifier limit and Expedition stacking are confirmed. | `apps/web/src/data/farm/tablets-1.0.json` | Each value has a 1.0 source, or is removed |
| 5 | Medium | Later | **Bring the Farm planner back.** The ranked list is live; the planner waits for item 4. The list leaves out investment and risk ratings, which have no 1.0 source; source them first. `breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `forbidden-rites-ritual` and `azmerian-wisps` stay hidden. | `lib/farmAvailability.ts`, `components/farm/*` (in `apps/web`) | `FARM_PUBLIC` is true, the install shortcut is back, the skipped Farm tests pass, Quick Picks and the map select are checked |
| 8 | Medium | Later | **Does a Breach Hive still waste Breach Tablet charges?** GGG's 1.0.0c note doesn't say. Expedition does still award Atlas points: 6 per Aberration kill, with no number for the other bosses. | `apps/web/src/data/trapNodes.ts:23`, `endgameUpdate.ts`, `bosses.ts:81` | Confirmed or removed |
| 10 | Low | Later | **Campaign rows still hidden:** the Act 4 and Act 5 Blood Basin quests. Act 4 has two answers (Ichor of Isolation, Solitary Confinement); Act 5 has only a guess. The Act 6 route has its second source (#134). | `leagueQuests.ts` | Second source or a live run agrees |
| 15 | Low | My steps 4 | **Checks never confirmed live:** the share card in Discord itself (the page already serves the right title, text and image to Discord's bot, seen 2026-12-27), and the link-import cache hit (runbook §3, uses production traffic). | Live site | Each seen working once |
| 16 | Later | [Core damage](docs/plans/core-damage-1-0.md) | **Spell damage in core.** Phases 1 (traps, #195) and 2 (shields, #198) are done: three of the six 1.0 reference codes meet the 25% bar. Phase 3 (hit spells, Detonate Dead) is optional and Addy decides. The calculator covers this; core is the fallback. | `packages/core/src/offence`, gaps listed in `test/offence-accuracy.test.ts` | Addy approves or drops phase 3 |
| 17 | Low | Later | **Saved farm plans keep old rolls.** A plan that uses one of the 12 modifiers whose values changed in #133 is called out of range until the player edits it. Hidden with the planner. | `apps/web/src/lib/farm/` | A plan saved before #133 loads without a false error |
| 18 | Low | Later | **1.0.1 Atlas text.** Secrets of the Ancients keeps its 1.0 text because Hotfix 5 turned its new Restricted Room effect off. The new Armaments of Evil and On the Wind lines use the patch notes' wording. | `packages/data/sources/atlas-tree-patches.json`, the 1.0.1 panel | The effect is added when GGG turns it back on; the two lines match the in-game text |
| 19 | Low | Later | **Guide rows hidden by batch 7.** Hilda and Mighty Prey, Doryani's Stitch the Flesh, Withered Willow anointing, Vaal Temple and Atziri (route, beacons, points), Atlas cluster pick orders, biomes, common mistakes, currency milestones. | `apps/web/src/data/*.ts` | Each row has a 1.0 source (bar under Settled) or stays hidden |
| 22 | Low | Later | **Core damage gaps found on the way.** Crossbow skills use the ammunition's multiplier, not the shot's; two weapons read the main hand only (PoB averages both); Leap Slam reads 2.44 attacks a second against PoB's 1.34; a support in the group applies even where it can't support the skill. | `packages/core/src/offence` | Each matches PoB on a reference code, or is dropped |

Ideas not planned: Trial of the Sekhemas and Conquerors Castle in Farm ([review-later](docs/plans/review-later.md) item 8).

- **Character page audit:** done. The [2026-12-26 audit](docs/plans/audits/2026-12-26-character.md)'s C1 to C12, C14, C15, C17 and C18 are fixed; C13 and C16 were not defects. The over-reserved spirit message wasn't seen on the live site (a core test covers it).
- **Card art:** Beira and Oriana exist only at 450 px wide, so they look soft at full size. They need a larger export.

## Blockers

- **Sources (4, 8, 10, 19):** answered on 2026-12-24; the result per question is in [research-1-0](docs/plans/research-1-0.md). `poe2db.tw` answered from cloud sessions on 2026-12-23, including its tablet, essence, Ultimatum and Atlas passive pages. What batch 6 did not find is listed in [review-later](docs/plans/review-later.md). GGG's pages need a real browser: a plain fetch gets only a JavaScript shell. What is still missing is a page that states the fact.
- **Cloud session limits:** `gh pr` and `gh issue` get a 403 (use `gh api`; a draft is marked ready with `POST .../pulls/{n}/ccr/ready_for_review`). Tag pushes and branch deletes were refused in earlier sessions. Playwright's Chromium works there against the live site (2026-12-27).

## My steps (Addy)

1. **Workers Builds variables:** make sure `NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES` and `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` are unset for Production and Previews. Leave `NEXT_PUBLIC_NINJA_PROXY_BASE` alone. Production looks right from outside (patch 1.0.1, current leagues, no outdated banner); Previews were not checked.
2. **Cloudflare:** finish the account steps from the #184 audit, and decide whether version and preview URLs need Cloudflare Access.
3. **In game:** the loot filter menu path on `/start`. That page is hidden, so this can wait. The Xbox check is dropped (2026-12-24).
4. **Share-link preview (item 15):** paste https://poe2-companion.demonad.workers.dev/character/K4tEPcZzs5T (a Shield Wall build) into Discord once and check that the card shows.
5. **Delete the empty release** `pob-calc-v0.28.0` and its tag when you like. Its name lacks the `-N` the release build needs, so it holds no files. The real one is `pob-calc-v0.28.0-1`.
6. **Beira and Oriana art:** export both larger if you want them sharp at full size.
7. **Personal preferences:** paste the findings-first sentence from `docs/working-with-claude.md`, if you haven't.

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
- A guide row counts as 1.0-sourced with two 1.0 sites, one 1.0 site plus PoE2DB or Atlas tree data, or the 2026-12-24 research; otherwise it's hidden (Addy, 2026-12-27). Where ConquestCapped and PoE2DB disagree on Arbiter of Ash resistances, the site follows PoE2DB.
- A trimmed copy of the campaign card kit is kept in `docs/design/campaign-cards/`, without private links (Addy, 2026-12-27).
- Batch 6 bar for a hidden row: game data or GGG confirms the effect, and advice needs one 1.0 guide that agrees. A contradicted row takes the source's figure.
- Unfinished content is hidden, not labelled: guide rows that aren't `confirmed` don't show, and where a confirmed row has one unverified sentence only that sentence goes. One exception: Atlas traps and search strings stay, without their "Unverified" labels, although 6 of 8 traps and 4 of 7 strings rest on one weak source (Addy, 2026-12-22). Armaments of Evil left the list because 1.0.1 reworked it.
- The 2026-12-24 research is used without opening its pages (Addy). Those rows use `research10Source`, whose note says so.
- `/dashboard` is a short endgame page with buttons to the Checklist and Atlas, out of search engines, while Farm is hidden (Addy, 2026-12-22).
- No usage tracking (Addy, 2026-12-22).
- Old changelog entries stay as written (Addy, 2026-12-22).
- No session links in commits or PRs (`attribution.sessionUrl` is false); the Co-Authored-By line stays.
- Browser (e2e) tests run in GitHub checks. Coding agents run them only when the owner asks (2026-12-22).
- Core TypeScript stays the calculator; the browser PoB engine is the answer key. Port a PoB mechanic into core only when a core calculation uses it.
- PoB2 (MIT) at the pinned commit is the only source for game mechanics. No RePoE, and no GPL code (`poe2brain`).
- poe.ninja URL import stays off while its Cloudflare challenge blocks it. Its small unused code stays.
- Saved IDs stay stable for progress, quests, Atlas and Character, including `RETIRED_ATLAS_CLUSTER_IDS`.
- Campaign level targets stay empty. Guide copy has Basic and Pro; Character analysis results do not.
- Share previews show the character name, class, ascendancy, level and main skill, never the account (#94).
- The owner's five 1.0 snapshots (`data/starterBuilds.ts`) open in Character's Builds and Compare tabs. The hidden `/builds` page still uses them too. The example character is one of them, Detonate Dead. Best in slot stays empty until there is evidence. 21 life-regen mods stay in `unresolvedStatIds`.
- Campaign rewards are rows, not a one-card deck or a grid (Addy, 2026-12-26). Card motion runs on phones although their automatic effects tier is Still, because it answers the player's own tap or drag; reduced motion and a picked Still stop it.
- Gilded Atlas v2: live sky and astrolabe on every page, `starmap.svg` only in the Home hero and character banner, no fake data. One main breakpoint, 980px, in range syntax.
- TypeScript stays on 5.9.x until typescript-eslint supports 7; `@types/node` stays on 22.x to match Node.
- Simpler site (Addy, 2026-12-24; all four batches live, #162, #163, #175, #176): Start here and Builds are hidden, not deleted. The header is five plain links for everyone, whatever `playerStage` is saved. Home's Next line follows Campaign while only Campaign steps are ticked (`lib/nextStep.ts`). The status list is on About the data only.
- Finishing the site (Addy, 2026-12-27): Farm comes back as a ranked list only and audit findings are checked before anyone fixes them.
- Layouts picked on 2026-12-27 (Addy), each over other drafts: Home is "Next step first", Campaign is the route line (the sliding card fan stays), the Reliquary is the open book. The Character page keeps its layout and findings are fixed in place; three new layouts were turned down.
- Campaign progress counts rewards only. The Acts 5 and 6 zone route is folded under the cards, not hidden or deleted (Addy, 2026-12-27).
- Essence Drain and Dark Consequences stay without a core estimate: Essence Drain's TotalDPS is 0 in PoB, Dark Consequences needs about seven mechanics for one support, and the browser engine covers both (Addy, 2026-12-27).

**Dropped**
- Web audit: preloading Cinzel, raising 11px text to 12px, retuning `--dmg-*` colours, moving the CSP into the header, more rate limits on `/api/pob-link` (it has them), removing `'wasm-unsafe-eval'` (the calculator needs it).
- Unspecced ideas: progress QR sync, snapshot diff, boss matrix, compact toggle, `share_target` callout.
- Blazing Critical auto-config (old item 11: helps very few builds) and creator PoB codes (old item 12: the six guide pages publish none).
- Duelist and Shadow constellation art; matching 0.5 legacy rolls; porting block, ailment, leech, radius and Decay maths to core.
- From the pob-redux review (MIT, `a2f6b33`): a patch queue on top of the PoB pin, and a corpus of thousands of real builds. Re-pin on PoB releases instead.

## Done

The last five batches. For older ones: `git log`, or the full table in `git show b8cd61d:STATE.md`.

| Batch | PRs | What it did |
|---|---|---|
| Character critique part 2 | #203 | Compare opens on the biggest gap, with grades, bars and the missing figures (CHAR-1 to 6) |
| Character critique part 3 | #205 | One build header and one grade mark; the verdict and grades on the first screen (CHAR-7, 11 to 14) |
| Character critique part 4 | #206 | Builds list rows show grades, main skill and largest hit (CHAR-23) |
| Character critique part 5 | #207 | Defence and the Sheet fold; one style on every tab (CHAR-16 to 22) |
| Builds links, narrow phones, old lines | #208 | Health-check links open the build's own tab; items 20 and 23 closed |

Closed without merging: #48, #82, #103, #145, #151 and #200 (each replaced), #136 (dropped), #166 (replaced by the trimmed card kit).

Labels code comments and tests use, and the PRs behind them:

- Finish plan: Batch 1 #185, 2 #187, 3 #174 and #186, 4 #188, 5 #190, 6 #191, 7 #192, 8 #189.
- Master plan: Batch 1 #147, 2 #148, 3 #150, 4 #149, 5 #152, 6 #154.
- PoB 0.26.0 upgrade (`pob-1-0`, Batches 0–2): #49–#54, #73. Web audit (A–F13): #70–#80, #84, #89, #94, #95.
- finish-1-0 PR 1–7: #81, #83, #85–#88, #92, #93, #96–#99. G1–G3, F13: #100–#102, #104, #105. N4: #107, #126.
- B3: #113, #119. B4, B7: #114, #115. B5, B6: #116–#118, #120. C1: #139, #141. C2: #140. D1–D7: #132–#135.
- Four-page critique (Home, Campaign, Reliquary, Character; `CHAR-1` to `CHAR-23` are Character): #197, #199, #201–#203, #205–#208.
- Other `Batch n.n`, `PR n` and phase labels are from earlier plans (#1–#61).
