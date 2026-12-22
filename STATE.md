# STATE

The one status file: what is live, what is open, what is settled, what is done. Verified against git, the code, CI and the live site at `main` @ `f80d860` (#144) on 2026-12-22. Update it in every PR, before merge.

Finished plans are deleted, not archived here: git history has them (`git log --diff-filter=D -- docs/plans`).

## Now

- **Site:** https://poe2-companion.demonad.workers.dev, Cloudflare Workers Builds from `main`. Bindings, limits and gotchas: [Cloudflare runbook](docs/runbooks/cloudflare.md).
- **Data:** PoB2 `0.27.0` (`fe64d19`), game `1.0.0`, tree `1_0`, extracted 2026-12-20. Guide content checked against 1.0.0c hotfix 5 on 2026-12-19 (`CHECKED_GAME`).
- **Browser calculator:** on. Phones (under 981 px with a touch pointer) start it on a tap; desktop starts it alone; iPhone and iPad are excluded. `pob-calc-v0.27.0-1` is on the same PoB2 commit as the data. How to move both: [PoB upgrade](docs/runbooks/pob-upgrade.md).
- **Old PoB codes:** a code saved before PoB 0.27.0 gets its quest rewards added back before the engine runs, when its own totals show they count (core `pob/quest-rewards.ts`). It takes two exact matches and none against; anything less and the engine isn't run.
- **Off on purpose:** Farm (`FARM_PUBLIC = false`), poe.ninja import (`NINJA_IMPORT_BLOCKED = true`).
- **GitHub:** no open issues. #136 (Tonight card on Home) was closed on 2026-12-22; its branch `claude/tonight-card` is still there. CI passed on #132 to #135 and #138 to #143. The last freshness run (2026-12-21, `65fe86c`) is green, but see item 1.

## Batch 5 handoff (paused 2026-12-22)

Paused at the owner's request. **No code has changed; batch 5 is not done.** Delete this section when the batch finishes. Reviewed: the live site at `ba7ee0d`, deployed, all checks green. Review skills used: `web-interface-guidelines`, `agent-skills:accessibility-engineering`.

**Checked** at 390x844, fresh profile: Home, Start, Campaign, Builds, Character (empty), Checklist, Atlas (Path tab), Trade (no search open), `/dashboard`, How it works, What's new, the offline page, the 404 page. No sideways page scroll, and no console errors apart from the 404 page's own request.

**Seen in screenshots or measured, not yet fixed or investigated**

| Where | What | Still to find out |
|---|---|---|
| Character (empty) | The config selector is cut off: the third option reads "No co…" (`components/ImportBar.tsx`) | Whether it scrolls sideways; wrap it if so |
| How it works | The "what works" table inside the card is squeezed to about one word per line in its second column | Which styles to stack it with on phones |
| Every page header | Logo link is 36 x 44 px; the menu button's tap area measured 41 px tall in a 44 px box | What overlaps the button |
| Campaign | "Pick a starter build" link is 20 px tall inside a much larger box | Make the whole box the link, or not |
| Offline page | "Saved on this device" is an empty box when opened directly | Whether the service worker path fills it, and what it shows with nothing saved |
| Home, What's new, How it works | Status rows say "Partial"; Builds cards say "Guide in progress"; How it works has a "not in use" farm planner archive | Owner's call: not on the plan's section 2 list, so ask before removing |

**Reported by the coordinating session, not yet confirmed here:** the stuck Link card on `/trade` covering mod search results. **Already in [review-later](docs/plans/review-later.md), not yet fixed:** the `step-juiced-loop` wording and the `step-chain-expedition` source note.

**Not started**
- Character with the example loaded (seven tabs), the other four Atlas tabs, menus, search, 1280 px, dead links.
- Full path (open a build, analyse, copy link, open in a fresh profile). No short link has been made, so there is no link for the Discord check yet.
- Saved progress from before the update, with ticks on hidden step ids.
- The two recommendations (example grade card below the first screen; `Spec:…Inc` as the "largest gap").
- Failing tests, fixes, `npm run check`, coverage, build, JS budget (only `npm ci` has run).

## Open work, in priority order

**Next: batch 5, final phone review**, from the [master plan](docs/plans/master-plan.md). Batches 1 to 4 are done. The site is finished when all five are merged.

"Goes to" names the master plan batch that covers the item, or **Later**, which means [review-later.md](docs/plans/review-later.md). Numbers stay the same when an item closes, so 2, 3, 6, 7, 11 and 12 are gone: 2 is done (batch 3), 3, 6 and 7 are done (#134), 11 and 12 are under Dropped.

| # | Priority | Goes to | Item | Where | Done when |
|---|---|---|---|---|---|
| **1** | High | Later | **Freshness check cannot see 1.0 patches.** It reads GGG's "Early Access Patch Notes" forum, whose newest numbered patch is 0.5.5h. Since C2 it warns "can't see 1.0 patches, check by hand" and the run summary no longer says "current", but a 1.0.0d still has to be spotted by hand. An automatic check needs a feed a script can read. | `scripts/pob2/freshness.mjs` (`PATCH_NOTES_URL`) and its test | It reads where GGG posts 1.0.x notes |
| 4 | High | Later | **Farm values.** 36 of the 48 tablet modifiers are confirmed for 1.0 (#133). Still 0.5.5 rolls: `t-magic-monsters`, `t-rare-monsters`, `t-monster-rarity`, `t-gold`, `t-experience`, `t-exp-remnant`, `t-ovs-boss-mod`, `t-ovs-hunted`, `t-item-quantity`, `t-exp-artifact`, `t-exp-remnant-effect`, `t-del-progress`, and all 15 Waystone modifiers. "Tier 16 by corruption, area level = tier + 64" is also unverified. The 6 / 10 Waystone modifier limit and Expedition stacking are confirmed. | `apps/web/src/data/farm/tablets-1.0.json` | Each value has a 1.0 source, or is removed |
| 5 | High | Later | **Bring Farm back.** Farm stays hidden; `/dashboard` is a short endgame page since batch 1. Ten strategies are sourced and could be a ranked list; the planner waits for item 4. The Expedition strategy text still says Irradiated Tablets roll 2 extra map modifiers; the confirmed value is 1 (`t-extra-modifiers`), so fix that line first. Four strategies have no 1.0 source and stay out (`breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `forbidden-rites-ritual`, `azmerian-wisps`). The old "Div/hr" returns are gone (#133). | `lib/farmAvailability.ts`, `data/strategies.ts`, `public/manifest.webmanifest`, `components/farm/*`, 6 e2e specs (all in `apps/web`) | The list is live. Planner: flag is true, install shortcut is back, the skipped Farm tests pass (31 `test()` blocks), Quick Picks and the map select are checked |
| 8 | Medium | Later | **Does a Breach Hive still waste Breach Tablet charges?** GGG's 1.0.0c note doesn't say. Expedition does still award Atlas points: 6 per Aberration kill, with no number for the other bosses. | `apps/web/src/data/trapNodes.ts:23`, `endgameUpdate.ts`, `bosses.ts:81` | Confirmed or removed |
| 9 | Medium | Later | **Guide rows still sourced from 0.5.x.** The site labels them; nobody has re-read them for 1.0. Bosses, roadmap, mechanics, benchmarks, biomes, currency milestones, common mistakes, and "Soul Cores whose value changed in 0.5.5". Trial of Chaos is partly done: leaving and resuming, rewards and the 30 rooms are confirmed; modifiers, wagers, Trialmaster Fates, chests and the new Soul Cores are not. | `apps/web/src/data/*.ts` rows using the 0.5 helpers in `sourceMeta.ts`; `components/AuditPanel.tsx` | Rows re-sourced on 1.0, or retired |
| 10 | Low | Later | **Single-source campaign rows:** the four Blood Basin league quests. The Act 6 route has its second source (#134). | `leagueQuests.ts` | Second source or a live run agrees |
| 13 | Low | Later | **Two code comments still point at `f13-proposal.md`.** Its sources have to move to `sourceMeta.ts` before it can go. "finish-1-0" stays in `monster-map-levels.json` on purpose, because the data build reads that file. | `startClasses.ts`, `sourceMeta.ts` (both in `apps/web/src/data`) | The file and both comments are gone |
| 14 | Low | My steps 3 | **Launch-week daily caps are still on.** The config says to lower `SHARE_DAILY_CAP` from 15000 to 5000 once launch traffic settles. | `apps/web/wrangler.jsonc` (`vars`) | Lowered, or kept on purpose |
| 15 | Low | Batch 5, My steps 6 | **Checks never confirmed live:** share-link preview tags (#89), and the link-import cache hit (runbook §3, uses production traffic). The project skills and `scripts/cloud/setup.sh` were seen working in a new cloud session on 2026-12-22. | Live site | Each seen working once |
| 16 | Later | Later, no research needed | **Spell, trap and shield damage in core.** No 1.0 reference build meets the 25% bar: spells and granted skills get no estimate, Fire Trap and Shield Wall read 96% low. 292 of 628 supports have a stat core can't read. The calculator covers this; core is the fallback. | `packages/core/src/offence`, gaps listed in `test/offence-accuracy.test.ts` | Main skill within 25% of PoB, bar not loosened |
| 17 | Low | Later | **Saved farm plans keep old rolls.** A plan that uses one of the 12 modifiers whose values changed in #133 is called out of range until the player edits it. Hidden with the planner. | `apps/web/src/lib/farm/` | A plan saved before #133 loads without a false error |
| 18 | Low | Later | **One e2e test can fail by timing.** "the Atlas guide drops Lightless Legions…" failed once on mobile (#133, run 50953318923) and passed on the next two runs. Likely cause, not reproduced: the test changes only the URL hash while Next.js is still starting, and Next writes the old URL back. | `apps/web/e2e/dash-atlas.spec.ts` | It waits for the page to be interactive, or opens the deep link in a fresh page |

Ideas not planned: add Trial of the Sekhemas and Conquerors Castle & Treasury to Farm (sources in [f13-proposal](docs/plans/f13-proposal.md)).

## Blockers

- **Sources (1, 4, 8, 9, 10):** `poe2db.tw` and `pathofexile2.com` answered from cloud sessions on 2026-12-22 (they were refused the day before). GGG's pages need a real browser: a plain fetch gets only a JavaScript shell. What is still missing is a page that states the fact.
- **Cloud session limits:** `gh pr` and `gh issue` get a 403 (use `gh api`). Tag pushes and branch deletes were refused in earlier sessions. Playwright's Chromium did run in a planning session on 2026-12-22, so try it before assuming e2e runs only in CI.

## My steps (Addy)

1. **Hosts:** nothing to do for the planned batches. `poe2db.tw`, `pathofexile2.com`, `maxroll.gg` and `pobb.in` are open. On 2026-12-22 `www.poe2wiki.net` and `mobalytics.gg` answered a plain fetch with 403.
2. **Workers Builds variables:** make sure `NEXT_PUBLIC_LIVE_PATCH`, `NEXT_PUBLIC_LEAGUES` and `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED` are unset for Production and Previews, and leave `NEXT_PUBLIC_NINJA_PROXY_BASE` alone. Production looks right from outside (patch 1.0.0, current leagues, no outdated banner); Previews were not checked.
3. **Daily caps (item 14):** say whether launch traffic has settled.
4. **In game or on the Xbox:** the loot filter menu path on `/start`, and whether a trade link opens the console realm.
5. **Delete leftover branches** when you like; none has work `main` needs: `claude/constellation-6a4ea0` (replaced by #45), `claude/eloquent-shannon-83ysk9` (merged as #87), `claude/preview-smoke-test` (throwaway), `dependabot/weekly-8a7fb94cf5` (replaced by #88), `gemini/fix-101-102-blockers` (replaced by #104), `claude/tonight-card` (closed as #136), `claude/exciting-cray-yz1gq1` (#145, replaced by the master plan).
6. **Share-link preview (item 15):** paste a short link into Discord or Reddit once and check that the card shows. Batch 5 stops and asks for this.

## Settled, don't reopen without new evidence

**Game facts**
- Halls of the Dead tattoos are permanent (in-game check, Dec 16; one guide disagrees). Venom Draught and Shark Fin picks can be changed (#119).
- Doryani's Act 6 reward counts, for 24 weapon set points in total. Arbiter kills give 3 Atlas points each; two guides agree and GGG gives no number (#119).
- Lumerius is the Act 5 boss and The Beast ends Act 6. poe2db puts Lumerius in Square of the Saviour, Act 5, area level 60 (#134).
- Three PoB 0.27.0 changes are accepted as shipped: Pure Brutality loses its 30% more Physical, three Monk skills leave Full DPS, Lich Despair DPS rises 12% (#127).

**Product**
- Unfinished content is hidden, not labelled: guide rows that aren't `confirmed` don't show. One exception: Atlas traps and search strings stay, without their "Unverified" labels, although 8 of 9 traps and all 7 strings rest on one weak source (Addy, 2026-12-22).
- `/dashboard` is a short endgame page with buttons to the Checklist and Atlas, out of search engines, while Farm is hidden (Addy, 2026-12-22).
- No usage tracking (Addy, 2026-12-22).
- Browser (e2e) tests run in GitHub checks. Coding agents run them only when the owner asks (2026-12-22).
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
| Claude settings | #128, #130 | Settings file repaired, `code-reviewer` agent added (removed later at the owner's request), UI skills moved to `.claude/skills/` |
| One status file | #131 | `STATE.md` rewritten, finished plans removed |
| Duet content tasks [D1–D7] | #132–#135 | Class facts, Act 6 route, ended-league text, 1.0 tablet values, PoB runbook moved, master plan added, What's new |
| Phone layout, advice first [C1] | #139, #141 | Next step under the grades, first ticks near the top, calculator on tap with a status per character slot, 44 px notice buttons, stat names in the yellow note, links land under the header |
| True logic [C2] | #140 | Damage grade edges match the rubric, "not graded" with Retry when data fails to load, data and checked patch labels, one named Atlas count, freshness can't pass on an old source |
| Rules and cloud setup | #142 | Project rules checked against the code, package rules moved beside their packages, cloud setup script, project skills cut from 7 to 3 |
| Finish plan | #146 | Master plan replaced by batches 1 to 5, `review-later.md` added, two decisions recorded |
| Batch 1: hide unfinished content | #147 | Rows that aren't `confirmed` are hidden (`lib/visibleRows.ts`), traps and search strings excepted; three Checklist sections and the on-hold wording removed; `/dashboard` is a short endgame page |
| Batch 2: phone layout at 390 px | #148 | Builds filters behind one button with an active count, Character and Atlas tabs on two rows, the Trade link card stuck above the tab bar; desktop unchanged |
| Batch 3: old PoB codes | #150 | Quest rewards of pre-0.27.0 codes restored for the engine, decided by exact fit with the code's totals; choice effect ids exported from PoB; `Buffer` fallbacks removed |
| Batch 4: saving and speed | #149 | One warning when a save is refused, unreadable data copied to `<key>:unreadable` before it is replaced, "Copy link" says when a short link fails, nav, menu, footer and Home links don't prefetch, star map preloaded on Home, Trade intro and labels in the static HTML. On a slowed phone, deployed preview against the live site: Home largest paint went from 2.3 to 1.3 s (about 400 kB downloaded) and Trade from 4.4 to 1.2 s |

Closed without merging: #48, #82, #103 and #145 (each replaced), #136 (dropped). See My steps 5.
