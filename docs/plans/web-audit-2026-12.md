# Web audit 2026-12: validated findings and task plan

Owner-approved 2026-12-17. Sources: two external audits (static/HTTP and live/deep, 2026-12-16), cross-checked against `main` at 047d1ac using the `poe2-ui` skills.
## Context
Two independent audits of the live site (static/HTTP audit + live/deep audit, 2026-12-16) were cross-checked against `main` (047d1ac) with the repo's `poe2-ui` skills (`poe2-site-rules`, `web-interface-guidelines`, `ui-type-and-space`, `ui-depth-and-wow`) as the rubric. Outcome: about 60% of the claims are real, small, local defects. Several are wrong (contrast, rate limit/cache, CSP, `/builds` redirect). One major issue was missed by both audits: **the browser PoB engine is OFF on live**. `pob-calc.lock.json` pins `v0.23.1-1` (7d6f530), but the data is PoB2 0.26.0 (3d6df1a). The `pob-calc-v0.26.0-1` release already exists, so the re-pin (Batch 2 part 2) is unblocked.

`STATE.md` is also stale: it says Gilded Atlas PR 6 is in progress, but it merged as #61, and #62–#69 have landed since.


## Cross-reference verdicts (audit claim → source truth)
| Claim | Verdict | Evidence |
|---|---|---|
| P0 `/whats-new` mobile dead loop | ✅ Confirmed | `DataStatusList.tsx:41` `hidden sm:grid`; `whats-new/page.tsx:24` reuses it |
| `/` highlights Start | ✅ Confirmed (by design) | `navLinks.tsx:105` `also:["/"]`; `isActive` uses a bare `startsWith` |
| Endgame dropdown has no active state | ◐ Partly | Visual `data-current` exists (`EndgameMenu.tsx:48`); `aria-current` is missing |
| `/builds` Suspense bailout | ✅ Confirmed | `builds/page.tsx:15` `fallback={null}` + `useSearchParams` |
| Placeholder build CTA enabled | ✅ Confirmed | `BuildPicker.tsx:62` has no `risk10==="unknown"` check |
| Character error far from form | ✅ Confirmed | `character/page.tsx:485` renders it after `#import-box` |
| 1.0 hero vs 0.5.5 farm card | ✅ Confirmed | `TIER_LIST_PATCH="0.5.5"` hard-coded (`strategies.ts:9`) |
| `/start` 0.5 badge over 1.0 classes | ✅ Confirmed | One file-level `SourceFlag` (`startClasses.ts:19`) |
| 26 vs 28 rewards | ◐ Both correct | 26 rewards + 2 bench unlocks (`campaign.ts:6`); copy is ambiguous |
| `Meta builds 0` tab | ✅ Confirmed | `metaBuildsLive.ts` demotes all 0.5.x rows under LIVE_PATCH 1.0 |
| `/checklist` 387–411 KB HTML | ✅ Confirmed | Reference panels don't pass `lazy` to `Accordion` |
| Ctrl K blank flash | ✅ Confirmed | `CommandPalette.tsx:42` empty `card h-14` fallback |
| Ctrl K ArrowDown broken | ? Unverified | Handler is correct; likely the `onMouseEnter` reset plus a faint highlight. Needs a browser check |
| Atlas overlay collisions | ? Plausible | `.atlas-tools` absolute over canvas (`atlas.css:4`). Needs a screenshot |
| `/trade` loading shell | ✅ Confirmed, low | `ManualPriceCheck.tsx:119` |
| `.select` no 16px mobile | ✅ Confirmed | `controls.css:91` targets `.input` only |
| sw.js DATA_FILES drift | ✅ Confirmed | `skill-levels.json` and `monk-gloves.json` missing (`sw.js:39`) |
| Userscript localhost `@match` | ✅ Confirmed, low risk | `copy-tools.mjs` copies verbatim |
| `--fs-*` px; 11px floor | ✅ Confirmed | `tokens.css:90`; 169 uses of fs-11/micro |
| Cinzel not preloaded | ✅ Confirmed | `layout.tsx:61` `preload:false`. Hero H1 is LCP |
| `text-wrap: pretty` absent | ✅ Confirmed | 1 use only |
| No sitemap lastmod / JSON-LD | ✅ Confirmed, low | `sitemap.ts` |
| `--dmg-chaos/fire` fail AA | ❌ Refuted | Never used as text; fills are validated at 3:1. `--dmg-chaos-ink` exists. Project rule: don't retune data colours |
| pob-link has no rate limit/cache | ❌ Refuted | `LINK_LIMIT` 20/60s/IP, daily cap, KV cache 30d/10m. Only per-site id shapes are missing |
| Dual CSP divergence | ❌ Intentional | `csp-hashes.mjs` derives a hash-only meta; `wasm-unsafe-eval` is needed by pob-calc |
| `/builds` direct-nav error | ❌ Refuted | Live: 307 → `/builds/` 200 |
| Tampermonkey guide should be `<details>` | ❌ Already is | `NinjaHandoffHelp.tsx:12` |
| Dead `/api/character`/`ladder` | ◐ Expected | Gated by `NINJA_IMPORT_BLOCKED` (`proxy.ts:31`). Measure before trimming |
| 39 media queries | ◐ Partly, low value | `.98`/`+1` convention applied inconsistently |
| **Missed by both: engine OFF** | ⚠ New | `engineMatchesData` false (`pobEngineBrowser.ts:39`) |
| **Missed: engine status only on Damage tab** | ⚠ New | `EngineStatus` rendered in `DamageTab.tsx:32` only. `OneZeroNotice` can't fire for 1.0 data |

## Task plan (each task is one small reviewable unit; one PR per phase)
Read `poe2-site-rules` and `apps/web/AGENTS.md` before starting each phase. UI phases need a green e2e run.

### Phase A — Quick defects (1 PR, all ≤30 min)
- **A1** `/whats-new`: add a `forceOpen` prop to `DataStatusList`. Pass it on whats-new and drop the "See the list" self-link there. e2e: mobile whats-new shows 5 rows.
- **A2** Nav: remove `also:["/"]` from Start (`navLinks.tsx:105`). `isActive` → `p===href || p.startsWith(href+"/")`. Update the nav.spec desktop `aria-current` assertion.
- **A3** `EndgameMenu` button: add `aria-current={current ? "true" : undefined}`.
- **A4** `/builds`: replace `fallback={null}` with the default unfiltered list. Either render `BuildPicker` without params, or read params in an effect. Check: `out/builds/index.html` contains "Use this build".
- **A5** Placeholder build card: when `risk10==="unknown"`, show a disabled "Coming after launch" CTA.
- **A6** `/character` error: render inside `ImportBar` under its button (pass `error`), and focus the textarea on failure.
- **A7** `controls.css`: 16px mobile rule covers `.input, .select, .input-area/textarea`.
- **A8** `sw.js` `DATA_FILES`: add the two JSONs, plus a unit test asserting the list equals the versioned `public/*.json` set.
- **A9** `copy-tools.mjs`: strip the localhost/127.0.0.1 `@match` lines in production builds.
- **A10** `globals.css`: add `p, li { text-wrap: pretty }`.

### Phase B — Patch-labelling honesty pass (1 PR)
One root cause: 0.5.x content under 1.0 labels.
- **B1** Farm module card and hero: derive the patch from the strategy rows' `asOfPatch` (drop the hard-coded `TIER_LIST_PATCH`). Make the hero lede match `patchStory` readiness.
- **B2** `/start`: put a source on each class row (or no badge on the 1.0 classes) instead of the file-level 0.5 flag.
- **B3** Rewards copy: derive from `REWARD_STEPS`, e.g. "26 permanent rewards + 2 bench unlocks", consistent with the campaign counter.
- **B4** Dashboard: hide the `Meta builds` count/tab when current = 0, with an "older data (0.5.x)" note.
- **B5** (optional) `/builds` cards: collapse the triple badges into one patch-status pill.

### Phase C — Character analysis (required for a clean `/character`; 2 PRs)
- **C1 Engine re-pin** (Batch 2 part 2, `docs/plans/pob-1-0-upgrade-handoff.md` §Part 2):
  1. Run `node apps/web/scripts/fetch-pob-calc.mjs --update pob-calc-v0.26.0-1`.
  2. Run `npm run pob2:oracle`.
  3. Delete `oracle-data-7d6f530/` and point `offence-accuracy.test.ts` at `packages/data/generated`.
  4. Un-skip the full-engine e2e.
  5. Run a browser check against the 1.0 Shadow fixture.
  6. Fill `ONE_ZERO_CONFIRMED`.
  7. Tick Batch 2.

  This turns the engine back on live.
- **C2** Result header line "Calc engine PoB2 {x} · Data PoB2 0.26.0 / tree 1.0 · {on|off}". Build it from the lock commit and `version.json`. Make `mismatchNotice()` name both versions.
- **C3** One "what's disabled" list that covers stale-tree and engine-mismatch, reusing `capabilitiesFor` (`core/src/capabilities.ts`). Retire or rework the dead `OneZeroNotice`. Move `EngineStatus` up from `DamageTab` to banner level. Keep analysis logic in core.
- **C4** `ItemBuilder.tsx` `staleReason`: stop calling an older 0.5 tree "newer".
- Out of scope (own track): Batch 3 mechanics, Batch 4 leagues/patch-day vars.

### Phase D — Performance and typography (1–2 PRs)
- **D1** `/checklist`: pass `lazy` to the heavy reference panels (PatchChanges, Glossary, MechanicsPrimer, EssenceCrafting, CommonMistakes). Keep anchor ids reachable. Target <150 KB HTML.
- **D2** Cinzel: preload it (measure LCP before and after on the Home hero), or keep it unpreloaded if there is no gain.
- **D3** `--fs-*` px → rem in `tokens.css`. At the default 16px root this is pixel-identical. Verify with 390/1440 screenshots. Raising 11→12px is the owner's call (PX8 decision).
- **D4** Ctrl K: preload on hover/focus and render an input-shell fallback. Browser-verify ArrowDown: switch `onMouseEnter`→`onMouseMove`, add listbox/`aria-activedescendant`, `scrollIntoView`, and a stronger active style.
- **D5** Atlas: screenshot at default zoom first. If confirmed, move the legend into `.atlas-bar` or pad the fit bounds.
- **D6** `/trade`: SSR intro plus a skeleton instead of a bare loading line.

### Phase E — Backlog (1 PR; Ideas not started)
- sitemap `lastModified` and WebApplication JSON-LD.
- Per-site id shapes in `pobLink.ts`.
- Breakpoint convention cleanup.
- Measure ninja dead-code weight.
- Ideas: progress export/import/QR sync, snapshot diff, boss readiness matrix, compact-mode toggle in the nav, share_target callout.

### Phase F — New findings after Phase E (planned 2026-12-17; owner picks what gets built)
Found on `main` at d39d97a and on the live site (browser at 1440 and 500 px). Nothing here was raised by the two audits or by phases A–E. Ranked by value for effort. **Owner** marks a call the owner has to make first.

- **F1** Home/What's new status rows say the 1.0 data hasn't landed. `src/data/dataStatus.ts:35` keeps "Paste a PoB code" at `limited` ("some checks stay off until the 1.0 data update") and `:59` keeps "Passive tree, items and gem data" at `pending` ("Updated once Path of Building 2 supports 1.0"). Since C1 the data is PoB2 0.26.0 with tree `1_0` (`version.json`, extracted 2026-12-14) and `capabilities.ts:5-7` runs every check on a 1.0 code. Set both rows to `ready` with new notes, and add a unit test that ties the `game-data` row to `version.json` `treeVersion` so it can't drift again. Same pass: `public/manifest.webmanifest:5` still describes "character analysis grounded in poe.ninja's own computed data"; use `SITE_DESCRIPTION`'s wording, with a test that the two match. Verify: Home and `/whats-new` at 1440 show Ready for both rows; `npm run check`.
- **F2** `/builds` promises a date it has passed. `BuildPicker.tsx:95` says the picks "get re-ranked on live 1.0 a few days after launch"; 1.0 launched 2026-12-11 and all six cards are still "as of patch 0.5", with Duelist/Shadow "Unknown until launch". Reword the note to say the re-rank is pending, with no date. The re-rank itself is F12. Verify: `builds.spec` and `/builds` copy.
- **F3** One route list. `app/sitemap.ts:9` lists 11 routes, but the error beacon's `lib/errBeacon.ts:13` and the Worker's `worker/errBeacon.ts:18` leave out `start`, `campaign` and `builds`, so errors there are counted as `other`. Add `lib/routes.ts` used by the sitemap and the client beacon, plus a parity test against the Worker's `ERR_ROUTES` (the Phase E `BUILD_SITE_IDS` pattern) and a test that every `app/*/page.tsx` is listed. Verify: `npm run check`; `sitemap.test`, `errBeacon.test`.
- **F4** Offline, an unsaved page opens as Home. `public/sw.js:201` answers any uncached navigation with the root's HTML, so a phone that goes offline and taps the Atlas shortcut gets Home's content under `/atlas/` with no word that it's offline. Add a small static `/offline/` page, cache it on install, and serve it for uncached navigations, with links to the pages that are cached. Verify: `serviceWorker.test`, plus an e2e that sets the context offline and opens an uncached route.
- **F5** Build the site once for the four e2e shards. `.github/workflows/ci.yml:155-171`: each shard runs `npm ci` and `npm run build`, so every PR builds the site four times. Add one build job that uploads `apps/web/out` and have the shards download it. Verify: same e2e result on the PR, and compare the CI wall time with the last PR.
- **F6** A first-load JS budget. `next.config.ts:28` still mentions "the Lighthouse job", which `ci.yml` no longer has, so nothing catches bundle growth: Phase E measured `/character` at 873.7 KB raw / 283.5 KB gzip of initial JS. Add a script that sums each route's first-load JS from `out/<route>/index.html` and fails above a committed budget (current size + 5%), run in the `check` or e2e job; drop the stale comment and the unused `ROOT_BASE_PATH`. **Owner**: whether to bring back Lighthouse CI too, which would also settle D2 (Cinzel LCP) but adds CI minutes. Verify: the script passes on `main` and fails when the budget is lowered. **Done** (owner: budget yes, Lighthouse no): `apps/web/scripts/js-budget.mjs` counts gzip bytes of each page's `<script src>` and script preloads under `_next/`, each chunk once, against `apps/web/js-budget.json` (2026-12-17 size + 5%); CI runs it in the `build-web` job after the build.
- **F7** Wider automated accessibility checks. `e2e/a11y.spec.ts:34,49` only runs axe's `wcag2a`/`wcag2aa` rules and never scans the 404 page, the open Ctrl K dialog or the open mobile menu. Add `wcag21aa` and `wcag22aa` and those three states; put any existing violation in `KNOWN` with its reason. Verify: the a11y spec on both projects. **Done**: tags `wcag2a`/`2aa`/`21a`/`21aa`/`22aa`; `target-size` runs as its own scan on every page, still minus the hit-area step toggles.
- **F8** Dependency updates. `.github/` has no Dependabot config, and `apps/web/package.json` pins `next` and `react` exactly, so security releases need someone to notice. Add a weekly, grouped Dependabot config for npm and GitHub Actions. **Owner**: opens bot PRs on the repo. Verify: Dependabot's config check on the PR. **Done** (owner: yes, one PR): `.github/dependabot.yml` puts npm and Actions in one `multi-ecosystem-groups` PR, Mondays 06:00 Edmonton.
- **F9** "Try an example character" on `/character`. Paste mode has no example; the only example (`ImportBar.tsx:12`) is a poe.ninja URL, which `NINJA_IMPORT_BLOCKED` stops. One button that loads a committed 1.0 PoB code would show a first-time visitor the full analysis with nothing to paste. **Owner**: which build. The only committed 1.0 code is the level 13 Shadow in `packages/core/test/reference/pob2-1-0` (7.7 KB); a levelled endgame build would show much more. Verify: an e2e that presses the button and waits for the verdict plate.
- **F10** Hide the dead poe.ninja URL tab while import is blocked. On live `/character` the "poe.ninja URL" tab only says "poe.ninja blocks URL imports right now" (`ImportBar.tsx:565`). Show only Paste while `NINJA_IMPORT_BLOCKED`; the tab comes back by itself when the flag flips. **Owner**: `lib/proxy.ts:22-29` keeps the tab on purpose. Verify: `character.spec`, `ninja-handoff.spec`.
- **F11** Share-link previews. `/character/<id>` 302s to `/character/?s=<id>` (`worker/shares.ts:255`), so a link pasted in Discord or Reddit shows the generic "Character Import" card. Have the Worker serve `character/index.html` through `HTMLRewriter` with `og:title`/`og:description` built from a small preview stored with the share (class, ascendancy, level, main skill), which the client sends when it creates the link. **Owner**: whether previews show the character's name (default: no), and the optional share-body field this needs. Verify: `shares.test` for the rewrite, and a crawler-style fetch of a short link on the preview deploy.
- **F12** One paste box on `/character`. The Paste tab has two forms that both take a PoB code ("poe.ninja code" and "PoB2 code"), and at 500 px the second Analyse button is below the fold. Merge them into one box that detects code, link or JSON, with the existing config toggle under it. **Owner**: changes the import flow and the e2e selectors. Verify: import e2e specs, the phone above-the-fold tests, and screenshots at 390/1440.
- **F13** 1.0 content refresh. **Owner** (needs sources): re-rank the six starter builds and rate Duelist/Shadow; re-rank the Farm tiers (`lib/patch.ts:99` "Ranks are from 0.5"). This is content work, not code, and it ends the F2 note.

### Dropped (don't do)
- Retune `--dmg-*` colours.
- Unify CSP into the header.
- Add a rate limit/cache to pob-link (already exists).
- Fix the `/builds` redirect.
- Move the Tampermonkey guide into `<details>` (already is).
- Remove `wasm-unsafe-eval`.

## Resume prompts (one new chat per phase)
- Phase A: "Do Phase A of docs/plans/web-audit-2026-12.md. Read poe2-site-rules and apps/web/AGENTS.md first. One PR, green e2e, then update STATE.md."
- Phase B: "Do Phase B (patch-labelling honesty pass) of docs/plans/web-audit-2026-12.md."
- Phase C1: "Do Phase C1 (engine re-pin to pob-calc-v0.26.0-1) per docs/plans/web-audit-2026-12.md and docs/plans/pob-1-0-upgrade-handoff.md Part 2."
- Phase C2–C4: "Do Phase C2–C4 (character engine/data line, disabled-checks list, staleReason) of docs/plans/web-audit-2026-12.md."
- Phase D: "Do Phase D of docs/plans/web-audit-2026-12.md. Browser-verify D4 and D5 before changing them."
- Phase F: "Do Phase F items <list the ones the owner approved> of docs/plans/web-audit-2026-12.md. Read poe2-site-rules and apps/web/AGENTS.md first. Skip any item marked Owner unless the owner has decided it."

## Verification
- Each phase uses the checks named in its tasks (e2e spec, `out/*.html` greps, screenshots at 390/1440), plus `npm run check` and the full e2e suite on the PR.
