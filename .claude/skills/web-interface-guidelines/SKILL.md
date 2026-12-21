---
name: web-interface-guidelines
description: Load this before reviewing any UI component or page for accessibility, focus, keyboard, forms, motion or touch issues, rather than reviewing from memory. Reviews UI code against Vercel's Web Interface Guidelines (accessibility, focus, forms, animation, typography, performance, touch). Use when asked to review UI, audit a page or component (e.g. "review X.tsx for focus and keyboard issues"), check accessibility, focus, keyboard or UX, or as the final pass on changed UI files.
---

# Web interface guidelines review

1. Read `references/command.md` (Vercel's rule list, MIT, pinned at commit 434b7f9 of vercel-labs/web-interface-guidelines).
2. Read the files or changed diff in scope. With no scope given, use the UI files changed on the current branch.
3. Check them against the rules and report findings in the `file:line` format that reference specifies.

On the PoE2 Companion, poe2-site-rules, the repo's `tokens.css`, `apps/web/DESIGN.md` and `apps/web/TASTE.md` override a guideline where they conflict. Known overrides, not findings there: headings are title case but buttons, labels and other UI text are sentence case; cards and controls may transition `border-color`/`color` on hover besides `transform`/`opacity`; user state lives in `localStorage`, so not every piece of state belongs in the URL.
