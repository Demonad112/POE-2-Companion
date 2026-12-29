# Decisions

Settled: don't reopen one without new evidence. Search this file, or read the one heading you need. A new decision goes under its heading in the PR that makes it, with who decided and the date. The limit is 12,000 characters (`scripts/check-claude-setup.mjs`): when it is full, cut what the code now shows.

## Game facts

- Halls of the Dead tattoos are permanent (in-game check, Dec 16; one guide disagrees). Venom Draught and Shark Fin picks can be changed (#119).
- Doryani's Act 6 reward counts, for 24 weapon set points in total. Arbiter kills give 3 Atlas points each; two guides agree and GGG gives no number (#119).
- Lumerius is the Act 5 boss and The Beast ends Act 6. poe2db puts Lumerius in Square of the Saviour, Act 5, area level 60 (#134).
- Two PoB 0.27.0 changes are accepted as shipped: three Monk skills leave Full DPS, Lich Despair DPS rises 12% (#127). The third, Pure Brutality losing its 30% more Physical, was a PoB bug that 0.28.0 fixed.
- PoB 0.28.0 has three bugs, accepted as shipped because `vendor/pob2` is never edited. Re-check them at the next pin:
  - Charged Staff adds no damage to quarterstaff attacks (the reference Monk loses 13%): `Data/Skills/act_int.lua:3324,3327` ask for `ModFlag.Staff`, now caster staves only. Core still counts it, as the gem's text says.
  - Thunderstorm's DPS reads 1000 times too low: `Data/SkillStatMap.lua:40` lacks `div = 1000`.
  - Fortifying Cry shows no figures: its new `weaponTypes = { Targe }` is checked against the main-hand weapon (`Modules/CalcActiveSkill.lua:559`), which is never a shield. Shield Wall is unaffected; the other shield skills with such a list weren't checked.

## Product

- A guide row counts as 1.0-sourced with two 1.0 sites, one 1.0 site plus PoE2DB or Atlas tree data, or the 2026-12-24 research; otherwise it's hidden (Addy, 2026-12-27). Where ConquestCapped and PoE2DB disagree on Arbiter of Ash resistances, the site follows PoE2DB.
- A trimmed copy of the campaign card kit is kept in `docs/design/campaign-cards/`, without private links (Addy, 2026-12-27).
- Batch 6 bar for a hidden row: game data or GGG confirms the effect, and advice needs one 1.0 guide that agrees. A contradicted row takes the source's figure.
- Unfinished content is hidden, not labelled: guide rows that aren't `confirmed` don't show, and where a confirmed row has one unverified sentence only that sentence goes. One exception: Atlas traps and search strings stay, without their "Unverified" labels, although 6 of 8 traps and 4 of 7 strings rest on one weak source (Addy, 2026-12-22). Armaments of Evil left the list because 1.0.1 reworked it.
- The 2026-12-24 research is used without opening its pages (Addy). Those rows use `research10Source`, whose note says so.
- `/dashboard` shows the ranked farm list; the planner stays hidden (Addy, 2026-12-27; this replaced the short page of buttons from 2026-12-22).
- No usage tracking (Addy, 2026-12-22).
- Old changelog entries stay as written (Addy, 2026-12-22).
- Farm values: tablet mods 1.0 dropped are removed and the rest carry 1.0 values; the Waystone model is rebuilt later, #216 (Addy, 2026-12-28). Sources: poe2crafting's 1.0.0 tablet pages and CFNBoost's 1.0 tablet guide (tablets); poe2db, poe2craft (1.0.0) and RankedBoost (1.0, 2026-12-20) for Waystones.
- Checklist labels are in sentence case, page headers don't repeat the patch line, and the Atlas points card is off the Checklist (Addy, 2026-12-28).
- Open work lives in GitHub issues, not in a file, and GitHub Actions don't check the Handoff (Addy, 2026-12-28).
- No session links in commits or PRs (`attribution.sessionUrl` is false); the Co-Authored-By line stays.
- CI doesn't run again when a PR is marked ready: drafts already get the full run. The cost is that a PR isn't retested then against a newer `main` (Addy, 2026-12-29).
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
- Two old-code edge cases stay as they are (#234; Addy, 2026-12-29). A code from before PoB 0.27.0 with a single matching stat, or only charm, flask or threshold choices picked, isn't run on the engine. Either +30 Spirit quest node may be added for either reward, because the data doesn't tie them to acts and the totals are the same.
- Wording and settings from #237 (Addy, 2026-12-29): the Sheet leaves out a critical damage multiplier of 0, the Farm planner archive is off About the data (`git show 7d83f71:apps/web/src/app/methodology/page.tsx` has it), and Builds cards drop "Guide in progress". The footer keeps its Settings column. The four weakly sourced Atlas traps stay, as decided on 2026-12-22.
- "This page fell over" after a deploy: the one-time reload (`lib/chunkReload.ts`) is accepted as the fix (#236; Addy, 2026-12-29).
- The PRs of plan #241 are merged once `ci-gate` is green, then checked on the live site (Addy, 2026-12-29).

## Dropped

- Web audit: preloading Cinzel, raising 11px text to 12px, retuning `--dmg-*` colours, moving the CSP into the header, more rate limits on `/api/pob-link` (it has them), removing `'wasm-unsafe-eval'` (the calculator needs it).
- Unspecced ideas: progress QR sync, snapshot diff, boss matrix, compact toggle, `share_target` callout.
- Blazing Critical auto-config (old item 11: helps very few builds) and creator PoB codes (old item 12: the six guide pages publish none).
- Duelist and Shadow constellation art; matching 0.5 legacy rolls; porting block, ailment, leech, radius and Decay maths to core.
- Core: crossbow skills use the ammunition's multiplier, not the shot's. No reference code has a crossbow (old item 22; Addy, 2026-12-28). A 2026-12-27 check found the real gap is reload time and bolt count: #238.
- Core: a support in the group applies even where it can't support the skill. On the eight reference codes only two Mark supports on Pounce mismatch, and they change no figure. `require` and `exclude` are already in `pob-skills.json` if a code ever shows it (old item 22; Addy, 2026-12-28).
- The in-game Xbox check (2026-12-24).
- Manifest screenshots for Android's install prompt (#236; Addy, 2026-12-29).
- From the pob-redux review (MIT, `a2f6b33`): a patch queue on top of the PoB pin, and a corpus of thousands of real builds. Re-pin on PoB releases instead.
- Speed leftovers (#233; Addy, 2026-12-29): Checklist and Atlas blocking on a slow CPU stays (longest task about 130 ms at 4x on the live site), and the short-link tests stay out of CI.

## Labels in code comments and tests

The PRs behind them:

- Finish plan: Batch 1 #185, 2 #187, 3 #174 and #186, 4 #188, 5 #190, 6 #191, 7 #192, 8 #189.
- Master plan: Batch 1 #147, 2 #148, 3 #150, 4 #149, 5 #152, 6 #154.
- PoB 0.26.0 upgrade (`pob-1-0`, Batches 0–2): #49–#54, #73. Web audit (A–F13): #70–#80, #84, #89, #94, #95.
- finish-1-0 PR 1–7: #81, #83, #85–#88, #92, #93, #96–#99. G1–G3, F13: #100–#102, #104, #105. N4: #107, #126.
- B3: #113, #119. B4, B7: #114, #115. B5, B6: #116–#118, #120. C1: #139, #141. C2: #140. D1–D7: #132–#135.
- Four-page critique (Home, Campaign, Reliquary, Character; `CHAR-1` to `CHAR-23` are Character): #197, #199, #201–#203, #205–#208.
- Other `Batch n.n`, `PR n` and phase labels are from earlier plans (#1–#61).
- "STATE item n" is a row of the old status file: 4 and 5 are now #216, 8 is #217, 10 is #218, 15 is #219, 16 is #220, 17 is #221, 18 is #222, 19 is #223. 22 was fixed in #210, dropped above, or is a known limit in `docs/site.md` (two weapons of different types). For the rest: `git show f76dabf:STATE.md`.
