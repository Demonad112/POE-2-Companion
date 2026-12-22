# STATE

The one status file: what is live, what is open, what is settled, what is done. Verified against git, the code, CI and the live site at `main` @ `65fe86c` (#129) on 2026-12-21. Update it in every PR, before merge.

Finished plans are deleted, not archived here: git history has them (`git log --diff-filter=D -- docs/plans`).

## Now

- **Site:** https://poe2-companion.demonad.workers.dev, Cloudflare Workers Builds from `main`. Bindings, limits and gotchas: [Cloudflare runbook](docs/runbooks/cloudflare.md).
- **Data:** PoB2 `0.27.0` (`fe64d19`), game `1.0.0`, tree `1_0`, extracted 2026-12-20. Guide content checked against 1.0.0c hotfix 5 on 2026-12-19 (`CHECKED_GAME`).
- **Browser calculator:** on. `pob-calc-v0.27.0-1` is on the same PoB2 commit as the data. How to move both: [PoB upgrade](docs/runbooks/pob-upgrade.md).
- **Off on purpose:** Farm (`FARM_PUBLIC = false`), poe.ninja import (`NINJA_IMPORT_BLOCKED = true`).
- **GitHub:** no open issues. One other open PR, #130 (moves the UI skills into `.claude/skills/`). CI and the freshness check are green on `65fe86c`, but see item 1.

## Open work, in priority order

The plan for what's next is the [master plan](docs/plans/master-plan.md): content tasks D1 to D7 first, then batches C1 to C6.

Review **1, 2 and 3** first. Status is **ready** (can start now), **blocked** (with what it waits on) or **needs me** (Addy).

| # | Priority | Status | Item | Where | Done when |
|---|---|---|---|---|---|
| **1** | High | ready in part: the new source needs `pathofexile2.com` | **Freshness check cannot see 1.0 patches.** It reads GGG's "Early Access Patch Notes" forum, whose newest numbered patch is 0.5.5h, and reports any older result as "matches". A 1.0.0d would pass as current. | `scripts/pob2/freshness.mjs` (`PATCH_NOTES_URL`, `newestPatch`, `evaluate`) and its test | It reads where GGG posts 1.0.x notes, a source older than `CHECKED_GAME` warns instead of passing, and a fixture test covers both |
| **2** | High | ready | **Codes saved before PoB 0.27.0 lose their quest rewards in the calculator.** The example matches 98 of 115 stats, and this fits 11 of the 17 misses: PoB 0.27.0 moved the rewards from Config to the tree, so Spirit falls by 100 (-30 to -130) and Life by 159. The other 6 rise with Armour (32,129 to 40,760), cause unknown. PoB itself gives the same numbers (`reference/poe2db-smith-*/oracle.json`), so our build of it is not at fault. The page's totals come from the code and are unaffected; the comparison, the skills the calculator adds and Item builder runs are. Core already handles old codes (`legacyQuestRewards`). | `packages/pob-calc/lua/calc.lua`, `packages/core/src/pob/engine.ts`; the pattern is in `code-breakdowns.ts` | An old code's quest rewards count in the engine run, or the page says why they don't; the Armour gap is explained |
| **3** | High | ready | **Start page has wrong class facts.** Spirit Walker is listed under Druid; the game data has it under Huntress. Warbringer and Amazon show A/S where the sourced rank is A, and Blood Mage leaves out its D/C starter rank. | `apps/web/src/data/startClasses.ts`; sourced ranks in [f13-proposal](docs/plans/f13-proposal.md) | Ascendancies match `passive-tree.json` and ranks match the sourced table |
| 4 | High | blocked: needs poe2db.tw or poe2wiki.net | **Farm values.** All 63 tablet and Waystone modifiers are 0.5.5 rolls marked unverified. Also open: Waystone mod limit (sources say 6, 8 or 10), Expedition stacking (+35% or +70%), Ancient Infuser. | `apps/web/src/data/farm/tablets-1.0.json` | Each value has a 1.0 source, or is removed |
| 5 | High | blocked by 4 | **Bring Farm back.** Old "Div/hr" returns sit on rows now labelled 1.0; four strategies have no 1.0 source (`breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `forbidden-rites-ritual`, `azmerian-wisps`). | `lib/farmAvailability.ts`, `data/strategies.ts`, `public/manifest.webmanifest`, `components/farm/*`, 6 e2e specs (all in `apps/web`) | Flag is true, install shortcut is back, the skipped Farm tests pass (31 `test()` blocks), Quick Picks and the map select are checked, old returns are dated or gone |
| 6 | Medium | ready | **Stale site text.** Campaign status still calls Doryani's reward "provisional" (settled in #119). The boss diagram says "0.5.5 FULL UNLOCK" for a rule 1.0 removed. A Ritual tip describes the ended Forbidden Rites league as live. What's new has no PoB 0.27.0 entry and still says the site uses the December 14 data. | `data/dataStatus.ts:102-103`, `components/diagrams/BossOrder.tsx:16`, `data/roadmap.ts:502`, `data/changelog.ts` (all in `apps/web/src`) | Each line is true for 1.0.0c or dated |
| 7 | Medium | blocked: needs a source, or an in-game look | **Lumerius: Act 5 or Act 6?** Campaign has Lumerius ending Act 5 and The Beast ending Act 6. Our own 1.0.0c row puts Lumerius under "Final Act 6 boss". | `apps/web/src/data/campaign.ts:627`, `endgameUpdate.ts` (`delta-1-0-0c-final-boss`) | Both files agree, with a source |
| 8 | Medium | blocked: needs a source | **Two 1.0.0c facts:** does a Breach Hive still waste Breach Tablet charges, and does Expedition still award Atlas points? | `apps/web/src/data/trapNodes.ts:23`, `endgameUpdate.ts`, `bosses.ts:81`, `roadmap.ts:579` | Confirmed or removed |
| 9 | Medium | blocked: needs 1.0 sources | **Guide rows still sourced from 0.5.x.** The site labels them; nobody has re-read them for 1.0. Bosses, roadmap, mechanics, benchmarks, biomes, currency milestones, common mistakes, Trial of Chaos, and "Soul Cores whose value changed in 0.5.5". | `apps/web/src/data/*.ts` rows using the 0.5 helpers in `sourceMeta.ts`; `components/AuditPanel.tsx` | Rows re-sourced on 1.0, or retired |
| 10 | Low | blocked: needs a second source | **Single-source campaign rows:** the Act 6 route and its area levels, and the four Blood Basin league quests. | `campaign.ts` (`act6Route`), `leagueQuests.ts` | Second source or a live run agrees |
| 11 | Low | ready | **Blazing Critical auto-config.** "Crit recently" no longer turns it on in PoB 0.27.0. Idea: a rule for `conditionBlazingCritical`. | `packages/pob-calc/lua/autoconfig.lua` | A crit build with the gem gets it suggested |
| 12 | Low | blocked: needs codes | **Creator PoB codes.** Six Mobalytics guides are link-only because their pages publish no code. | `apps/web/src/data/starterBuilds.ts` | A code decodes and matches its card |
| 13 | Low | ready | **Code comments point at old plan names** (`docs/plans/*`, "finish-1-0 PR n"). They are why two files are still in `docs/plans/`. | `package.json`, `startClasses.ts`, `sourceMeta.ts`, `e2e/pob-engine-browser.spec.ts`, `monster-map-levels.json`, three core tests and `test/pob2/poe2db-1-0/README.md` (which also calls the reference codes byte copies; #127 re-saved them) | Comments updated, then the two files can move |
| 14 | Low | needs me | **Launch-week daily caps are still on.** The config says to lower `SHARE_DAILY_CAP` from 15000 to 5000 once launch traffic settles. | `apps/web/wrangler.jsonc` (`vars`) | Lowered, or kept on purpose |
| 15 | Low | needs me | **Checks never confirmed live:** share-link preview tags (#89), the link-import cache hit (runbook §3, uses production traffic), and the UI skills loading in a new cloud session (#130, which replaces the plugin from #69 and #128). | Live site; #130 | Each seen working once |
| 16 | Later | ready, large | **Spell, trap and shield damage in core.** No 1.0 reference build meets the 25% bar: spells and granted skills get no estimate, Fire Trap and Shield Wall read 96% low. 292 of 628 supports have a stat core can't read. The calculator covers this; core is the fallback. | `packages/core/src/offence`, gaps listed in `test/offence-accuracy.test.ts` | Main skill within 25% of PoB, bar not loosened |

Ideas not planned: add Trial of the Sekhemas and Conquerors Castle & Treasury to Farm (sources in [f13-proposal](docs/plans/f13-proposal.md)).

## Blockers

- **Sources (1, 4, 5, 7, 8, 9):** cloud sessions were refused by `poe2db.tw` and `pathofexile2.com` on 2026-12-21. GGG's 1.0 notes are on the second one.
- **Cloud session limits, from earlier sessions:** tag pushes and branch deletes were refused, and Playwright's browser would not install, so e2e runs in CI.

## My steps (Addy)

1. **Allow these hosts** in the Claude environment's network settings before the planning session: `poe2db.tw`, `pathofexile2.com`, `www.poe2wiki.net`, `maxroll.gg`, `mobalytics.gg`, `pobb.in`.
2. **Workers Builds variables:** make sure `NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES` and `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` are unset for Production and Previews, and leave `NEXT_PUBLIC_NINJA_PROXY_BASE` alone. Production looks right from outside (patch 1.0.0, current leagues, no outdated banner); Previews were not checked.
3. **Daily caps (item 14):** say whether launch traffic has settled.
4. **In game or on the Xbox:** which act Lumerius ends (item 7), the loot filter menu path on `/start`, and whether a trade link opens the console realm (`/trade` says unverified).
5. **Delete leftover branches** when you like; none has work `main` needs: `claude/constellation-6a4ea0` (replaced by #45), `claude/eloquent-shannon-83ysk9` (merged as #87), `claude/preview-smoke-test` (throwaway), `dependabot/weekly-8a7fb94cf5` (replaced by #88), `gemini/fix-101-102-blockers` (replaced by #104).

## Settled, don't reopen without new evidence

**Game facts**
- Halls of the Dead tattoos are permanent (in-game check, Dec 16; one guide disagrees). Venom Draught and Shark Fin picks can be changed (#119).
- Doryani's Act 6 reward counts, for 24 weapon set points in total. Arbiter kills give 3 Atlas points each; two guides agree and GGG gives no number (#119).
- Three PoB 0.27.0 changes are accepted as shipped: Pure Brutality loses its 30% more Physical, three Monk skills leave Full DPS, Lich Despair DPS rises 12% (#127).

**Product**
- Core TypeScript stays the calculator; the browser PoB engine is the answer key. Port a PoB mechanic into core only when a core calculation uses it.
- PoB2 (MIT) at the pinned commit is the only source for game mechanics. No RePoE, and no GPL code (`poe2brain`).
- poe.ninja URL import stays off while its Cloudflare challenge blocks it. Its small unused code stays.
- Saved IDs stay stable for progress, quests, Atlas and Character, including `RETIRED_ATLAS_CLUSTER_IDS`.
- Campaign level targets stay empty. Guide copy has Basic and Pro; Character analysis results do not.
- Share previews show the character name, class, ascendancy, level and main skill, never the account (#94).
- `/builds` keeps the owner's five 1.0 snapshots; Best in slot stays empty until there is evidence. 21 life-regen mods stay in `unresolvedStatIds`.
- Gilded Atlas v2: live sky and astrolabe on every page, `starmap.svg` only in the Home hero and character banner, no fake data. One main breakpoint, 980px, in range syntax.
- TypeScript stays on 5.9.x until typescript-eslint supports 7; `@types/node` stays on 22.x to match Node.

**Dropped**
- Web audit: preloading Cinzel, raising 11px text to 12px, retuning `--dmg-*` colours, moving the CSP into the header, more rate limits on `/api/pob-link` (it has them), removing `'wasm-unsafe-eval'` (the calculator needs it).
- Unspecced ideas: progress QR sync, snapshot diff, boss matrix, compact toggle, `share_target` callout.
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
| Farm hold and rules [N4] | #107, #126 | Farm hidden; 1.0.0c tablet rules in, values still 0.5.5 |
| 1.0 progression and release | #108, #110, #111 | Atlas and Checklist progression, release status and changelog, starter guides split from snapshots |
| Atlas 1.0.0c refresh | #112 | Desert Adept, through `packages/data/sources/atlas-tree-patches.json` |
| Campaign evidence [B3] | #113, #119 | Only confirmed rewards counted; disputed facts settled |
| Methodology, polish [B4, B7] | #114, #115 | Methodology rewritten for 1.0; reduced motion and mobile fixes |
| Character compare [B5, B6] | #116–#118, #120 | Overcap advice, Reference slot, Compare Both, Analyze in Character on 5 snapshots |
| Phone layout | #121–#123 | New tab bar; Atlas opens on a list |
| 1.0.0c and freshness | #124, #125 | Daily stale-data check; 1.0.0c endgame copy |
| PoB 0.27.0 | #127, #129 | Data, oracles and calculator on 0.27.0 |
| Claude settings | #128 | Settings file repaired, `code-reviewer` agent added |

Closed without merging: #48, #82, #103 (each replaced, see My steps 5).
