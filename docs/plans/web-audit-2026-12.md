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

## Verification
- Each phase uses the checks named in its tasks (e2e spec, `out/*.html` greps, screenshots at 390/1440), plus `npm run check` and the full e2e suite on the PR.
