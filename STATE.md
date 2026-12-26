# STATE

The one status file: what is live, what is open, what is settled, what is done. Verified against git, the code, CI and the live site at `main` @ `f80d860` (#144) on 2026-12-22 (trimmed and fragments folded 2026-12-26, not re-verified). PRs don't edit it: they add a file in [docs/state](docs/state/README.md), folded in here later. Read both.

Finished plans are deleted, not archived here: git history has them (`git log --diff-filter=D -- docs/plans`).

## Now

- **Site:** https://poe2-companion.demonad.workers.dev, Cloudflare Workers Builds from `main`. Bindings, limits and gotchas: [Cloudflare runbook](docs/runbooks/cloudflare.md).
- **Data:** PoB2 `0.28.0` (`e149e23`), game `1.0.1`, tree `1_0`, extracted 2026-12-24. Guide content checked against 1.0.0c hotfix 5 on 2026-12-19; `CHECKED_GAME` stays there until someone reads GGG's 1.0.1 notes.
- **Browser calculator:** on, `pob-calc-v0.28.0-1` (`e149e23`), the same PoB2 commit as the data. Phones (under 981 px with a touch pointer) start it on a tap; desktop starts it alone; iPhone and iPad are excluded. How to move both: [PoB upgrade](docs/runbooks/pob-upgrade.md).
- **Old PoB codes:** a code saved before PoB 0.27.0 gets its quest rewards added back before the engine runs, when its own totals show they count (core `pob/quest-rewards.ts`). It takes two exact matches and none against; anything less and the engine isn't run.
- **Off on purpose:** Farm (`FARM_PUBLIC = false`), poe.ninja import (`NINJA_IMPORT_BLOCKED = true`), and the Start here and Builds pages (`START_PUBLIC` / `BUILDS_PUBLIC` = false in `lib/pageAvailability.ts`; `public/_redirects` sends `/start` to Campaign and `/builds` to Character's builds). To bring a page back, flip its flag and delete its redirect rows.
- **GitHub:** the last freshness run recorded here (2026-12-21) was green, but see item 1.
- **Campaign and Reliquary:** Campaign ticks and Reliquary claims are the same data (`e2e/reliquary-sync.spec.ts`). Rules for current, next and missed cards are in `lib/reliquaryBinder.ts`; `/reliquary/` sits under More with Campaign as the current tab. The hand holds every claimed card. A reward with a bonus pick asks for it before it can be claimed. Permanent rewards sit below the open act.
- **JS budget:** Campaign glossary links and the Home card hand (`ReliquaryPeekHand`) load after the page to stay inside it.
- **About the data:** `/methodology/` holds data status and the changelog; `public/_redirects` sends the old changelog page there.

## Open work, in priority order

**Next:** before the site is finished, the Discord card check (My steps 6). Leftovers from the UI batch are under "UI batch" in [review-later](docs/plans/review-later.md).

"Goes to" is **Later** ([review-later.md](docs/plans/review-later.md)) or a step under My steps. Item numbers are never reused.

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
| 15 | Low | My steps 6 | **Checks never confirmed live:** share-link preview tags (#89), and the link-import cache hit (runbook §3, uses production traffic). The project skills and `scripts/cloud/setup.sh` were seen working in a new cloud session on 2026-12-22. | Live site | Each seen working once |
| 16 | Later | Later, no research needed | **Spell, trap and shield damage in core.** No 1.0 reference build meets the 25% bar: spells and granted skills get no estimate, Fire Trap and Shield Wall read 96% low. 292 of 628 supports have a stat core can't read. The calculator covers this; core is the fallback. | `packages/core/src/offence`, gaps listed in `test/offence-accuracy.test.ts` | Main skill within 25% of PoB, bar not loosened |
| 17 | Low | Later | **Saved farm plans keep old rolls.** A plan that uses one of the 12 modifiers whose values changed in #133 is called out of range until the player edits it. Hidden with the planner. | `apps/web/src/lib/farm/` | A plan saved before #133 loads without a false error |

Ideas not planned: add Trial of the Sekhemas and Conquerors Castle & Treasury to Farm (sources in [f13-proposal](docs/plans/f13-proposal.md)).

- **Character page audit (2026-12-24):** the 8 major issues are fixed (#157); 13 minor and 5 polish findings are untouched. The over-reserved spirit message wasn't seen on the live site (a core test covers it).
- **Card art:** Beira and Oriana exist only at 450 px wide, so they look soft at full size. They need a larger export.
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
8. **Require `ci-gate` on `main`** if it isn't already (auto-merge doesn't wait without it). Widen the environment's network allowlist only if wanted. Paste the findings-first sentence from `docs/working-with-claude.md` into personal preferences.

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
- Simpler site (Addy, 2026-12-24; plan in [simpler-site](docs/plans/simpler-site/README.md)): Start here and Builds are hidden, not deleted. The header is five plain links for everyone, whatever `playerStage` is saved. Home's Next line follows Campaign while only Campaign steps are ticked (`lib/nextStep.ts`). The status list is on About the data only.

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
| Campaign Reliquary binder | `claude/reliquary-binder` | Reliquary page rebuilt for phones: next card, act tabs, missed-card bar, card sheet with picks, act window; the filter deck and inspector are gone |
| Workflow setup | `claude/workflow-setup-14` | One `ci-gate` check that also reports on docs-only PRs, auto-merge rule, state fragments, shorter `STATE.md`, never-break rules in root `AGENTS.md`, open-PR summary at session start |
| Agent docs | `claude/serene-edison-djld1m` | Standard header on `CLAUDE.md`, single web test command, `page-audit` skill (findings go in `docs/plans/audits/`) |
| Playwright launch | `claude/serene-edison-djld1m` | `phone-ui-checker` and `page-audit` name the Chromium binary, because cloud machines have an older browser build than the repo's Playwright wants |
| Campaign cards, second look | `claude/reliquary-card-motion` | Live fans on Campaign and the Reliquary, full-size cards that turn over, Campaign rewards as rows; Copy build summary removed, the share card title links to the binder |

Closed without merging: #48, #82, #103, #145 and #151 (each replaced), #136 (dropped). See My steps 5.

Labels code comments and tests use, and the PRs behind them:

- Master plan: Batch 1 #147, 2 #148, 3 #150, 4 #149, 5 #152, 6 #154.
- PoB 0.26.0 upgrade (`pob-1-0`, Batches 0–2): #49–#54, #73. Web audit (A–F13): #70–#80, #84, #89, #94, #95.
- finish-1-0 PR 1–7: #81, #83, #85–#88, #92, #93, #96–#99. G1–G3, F13: #100–#102, #104, #105. N4: #107, #126.
- B3: #113, #119. B4, B7: #114, #115. B5, B6: #116–#118, #120. C1: #139, #141. C2: #140. D1–D7: #132–#135.
- Other `Batch n.n`, `PR n` and phase labels are from earlier plans (#1–#61).
