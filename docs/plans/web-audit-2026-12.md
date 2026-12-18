# Web Audit 2026-12 — Open Items & Dropped Claims

Trimmed to remaining work after Phases A–F landed. Full historical cross-check table lives in git history before 2026-12-18.

## Completed
- **Phase A (#72):** quick defects (`/whats-new` mobile list, nav active state, Endgame `aria-current`, `/builds` SSR, placeholder build CTA, `/character` error placement, 16px mobile selects, `sw.js` `DATA_FILES` test, userscript `@match` strip, `text-wrap-style: pretty`).
- **Phase B (#71):** B1–B4 patch-labelling honesty pass (farm/hero patch derivation, per-class `/start` flags, 26+2 rewards copy, Dashboard `Meta builds` older-data note).
- **Phase C1 (#73) & C2–C4 (#74):** browser engine re-pinned to `pob-calc-v0.26.0-1` (engine back ON), `CharacterStatus` banner line, `disabledChecks`/`treeMismatchText`, `OneZeroNotice` retired.
- **Phase D (#75):** D1 lazy checklist panels, D3 rem `--fs-*` tokens, D4 Ctrl K listbox/preload, D5 Atlas tools row above canvas, D6 `/trade` skeleton.
- **Phase E (#76):** sitemap `lastModified`, Home `WebApplication` JSON-LD, per-site `BUILD_SITE_IDS`/`POB_LINK_IDS` parity, range media queries (`width >= N`), ninja dead-code measurement (2.4 KB gzip; kept).
- **Phase F1–F5 (#80), F6–F7 (#78), F10 & F12 (#79):** dynamic status rows, `/builds` re-rank copy, `lib/routes.ts` parity, `/offline/` SW fallback, CI `build-web` once, `js-budget.mjs` (no Lighthouse CI), WCAG 2.0/2.1/2.2 axe scans, hidden dead poe.ninja URL tab, single paste box on `/character`.
- **F8 (Dependabot):** added in `#78`, then deleted in `c6fe52c` (PR `#82` remains open).

## Remaining / Waiting on Owner

> **2026-12-18:** F9 and B5 are done (#84). F11 and F13 are approved and scheduled, and D2, PX8 and Phase E are dropped: see [`finish-1-0.md`](finish-1-0.md). The table below is the original record.

| ID | Item | Status / Owner Decision Needed |
|---|---|---|
| **F9** | "Try an example character" button on `/character` | **Unblocked on data (#81):** 5 poe2db 1.0 codes are in `packages/core/test/pob2/poe2db-1-0/`. Owner picks which build to load (e.g. `smith-of-kitava-shield-wall-99` or `lich-essence-drain-96`). Verify: e2e clicks button and waits for verdict plate. |
| **F11** | Share-link OG previews (`/character/<id>`) | Worker serves `character/index.html` through `HTMLRewriter` with `og:title`/`og:description` from a small preview stored with the share (class, ascendancy, level, main skill). Owner confirms whether character name is included (default: no) and approves the share-body field. |
| **F13** | 1.0 content refresh | Content work (needs sourced 1.0 rankings): re-rank the 6 starter builds (plus Duelist/Shadow) and Farm tiers (`lib/patch.ts:99`). |
| **B5** | `/builds` cards single patch-status pill | Optional polish (skipped during Phase B because Phase A edited `BuildPicker.tsx`). |
| **D2** | Cinzel font preload | Optional; not done because Lighthouse CI was declined (LCP unmeasured). |
| **PX8** | Raise 11px floor (`--fs-11`) → 12px | Owner call (Phase D3 converted px → rem without changing visual size). |
| **Ideas** | Phase E backlog | Unspecced feature work: progress export/import/QR sync, snapshot diff, boss readiness matrix, compact-mode toggle in nav, `share_target` callout. |

## Dropped (Do Not Do)
- Retune `--dmg-*` colours (validated as non-text fills at 3:1; `--dmg-chaos-ink` exists).
- Unify CSP into the header (`csp-hashes.mjs` intentionally derives hash-only meta).
- Add a rate limit/cache to `/api/pob-link` (already exists: `LINK_LIMIT` + daily cap + KV cache).
- Fix `/builds` redirect (live returns 307 → `/builds/` 200).
- Move the Tampermonkey guide into `<details>` (already is).
- Remove `'wasm-unsafe-eval'` (required by `pob-calc`).
