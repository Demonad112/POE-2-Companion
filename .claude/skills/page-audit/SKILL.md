---
name: page-audit
description: Audit one page of the site as a first-time player on phone and desktop, rank the findings and save them in the repo. Use when asked to audit, critique or re-audit a page. Read-only for site code.
---

# Page audit

Argument: the page route. Default `/character/`.

An audit reports. It changes no site code, and fixes are a separate task the owner picks from the list.

## Before looking

- Read the page's heading in `docs/site.md`, `docs/decisions.md`, `apps/web/TASTE.md` and `apps/web/DESIGN.md`, and run `npm run handoff` for the open issues. Settled decisions and open issues are not findings.
- Read earlier audits of this page in `docs/plans/audits/`. Re-check each open row first and keep its id.
- For `/character/`, also re-check `character-walkthrough.md` beside this file.

## Look

Audit the live site (URL in `docs/site.md`): it is what players see. Build locally only if the question is about unmerged code.

- Measure as in steps 3 and 4 of `.claude/agents/phone-ui-checker.md`: widths 280, 390 and 1440, your own Playwright script, work files in the scratchpad. Against the live site from a cloud session, launch Chromium with `proxy: { server: process.env.HTTPS_PROXY }`. Never turn TLS checking off.
- Read the screenshots. A measurement alone is not a finding about how something looks.
- Visit every state the page has: empty, bad input, loading, loaded, and every tab, dialog and menu. For Character, load "Try an example character", then paste one code from `packages/core/test/reference/`.

## Judge

- **First-time player:** can they get their own result, and do they know what to do next?
- **Contradictions:** two parts of the page that give different advice or figures.
- **First phone screen:** the thing to act on is visible without scrolling.
- **Words:** terms explained where first shown, matching `CONTEXT.md`.
- **Access:** keyboard order and focus, names on controls, contrast, tap targets of at least `--tap-min`, reduced motion.
- **Failures:** console errors, sideways scroll, covered or clipped content.

Confirm each finding a second time before listing it, and name the file:line that likely causes it, or say the cause is unknown.

## Save and report

Write `docs/plans/audits/YYYY-MM-DD-<page>.md`, so the list does not live only in a chat:

| id | severity | width | what a player sees | likely cause | status |
|---|---|---|---|---|---|

Severity: **Major** (blocks or misleads), **Minor** (slows or confuses), **Polish**. Status: open, fixed, or dropped by owner. Order worst first. Under the table, list the pages, widths and states checked, and what was not checked. If rows are left open, make one issue that links to the file, so the handoff shows them.

This repo is public: no session links, private artifact links or personal details in the file.

Then give the owner the counts and the top five, and ask which to fix.
