---
name: verify
description: See a change working in the real site before a push, with a ready-made script that opens pages, measures them and takes screenshots. Use after a change to apps/web or to what core shows on a page, when asked whether something works or how it looks, and to check the preview or live site after a deploy. Not the e2e suite.
---

# Verify

Tests can pass while the page is broken. Open what you changed, use it as a player would, and look at it.

## 1. Build

Use `apps/web/out` if it is newer than every changed source file. Otherwise:

```bash
NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid npm run build -w @poe2/web
```

Never build while another build or test run is going. For the preview or live site, skip this and pass `--base`.

## 2. Look

```bash
node .claude/skills/verify/look.mjs checklist/ atlas/                    # built site, 390 and 1440 px
node .claude/skills/verify/look.mjs --example character/                 # with the example character loaded
node .claude/skills/verify/look.mjs --base https://poe2-companion.demonad.workers.dev --example character/
```

| Option | Does |
|---|---|
| `--widths 280,390,1440` | Other widths. Under 800 is a phone with touch |
| `--save file.json` | Starts with this saved state (the `poe2-endgame-companion:v1` value) |
| `--engine` | Lets the PoB engine load: about 25 s and 500 MB a page. Without it the page stays at "loading" |
| `--screens 12` | How many screens of each page to photograph. Default: 3. It says how much is left |
| `--out dir` | Where screenshots go. Default: a new temp folder |

It serves the build itself on a free port. It reports page and console errors, failed requests, sideways scroll, text wider than its box, covered controls and small tap targets, and saves screenshots. It skips controls inside a sentence. Exit 1 means it found something, which can be older than your change: compare with a page the diff doesn't touch, or with the live site.

Then **Read the screenshots**. A clean report says nothing about how the page looks. Check too that the data had loaded: the script waits for the page, not for each figure.

## 3. Use it

The script doesn't press the thing you changed. Do that in a short script of your own in the scratchpad: a `.cjs` file that starts with `const { chromium } = require('playwright')`, launches it as `look.mjs` does, and runs with `NODE_PATH=<repo>/node_modules`. For the built site, start `apps/web/e2e/serve.mjs` with your own `E2E_PORT` (not 4321, which the e2e suite uses) and stop it by its process id. Never install Playwright or a browser.

- Do what a player would, then check that the result is on screen and still there after a reload.
- Try the empty state, a bad paste and a long name when the change can meet them.
- **Saved data:** start from a save in the old shape (`--save`), and check that nothing the player ticked is lost.
- **Core only:** run the golden tests, then open Character with `--example` and read the figure that should have moved. Compare it with PoB's figure for a code in `packages/core/test/reference/`.

## Rules

- Never run `playwright test` or `npm run e2e` here: that needs the owner's yes. The limits CI enforces are in `apps/web/e2e/layout.spec.ts`, `phone-layout.spec.ts` and `nav.spec.ts`.
- Report what you opened, at which widths and states, and what you didn't check.
