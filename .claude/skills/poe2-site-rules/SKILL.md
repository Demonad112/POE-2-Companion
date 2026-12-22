---
name: poe2-site-rules
description: Project facts, design tokens, hard constraints and verification steps for the PoE2 Endgame Companion site (poe2-companion.demonad.workers.dev, repo Demonad112/POE-2-Companion). Use before any UI, styling, React or layout work on that site (reviews and performance fixes included), before calling such work done, and when asked what to run or check before merging a UI change there (build, screenshots, above-the-fold e2e).
---

# PoE2 Companion site rules

`apps/web/src/app/tokens.css`, `apps/web/DESIGN.md`, `apps/web/TASTE.md` and the repo's `AGENTS.md` files are the source of truth. Read them first; if they disagree with this skill, they win. Gilded Atlas v2 is the target: match the owner's mockups, don't invent a third look.

This skill is the base, not the whole job. Also load the one that fits the task: reviewing a component or page for accessibility, focus or keyboard → `web-interface-guidelines`; re-renders, bundle size or slow React → `vercel-react-best-practices`. Type, spacing, depth, motion and polish rules are in `DESIGN.md` and `TASTE.md`.

For a redesign, first build 3 static options that differ in structure (not just colour), outside `apps/web`. Look at each at 1440 and 390 wide, fix the worst defects and recommend one. Page-to-page morphs already exist (`NavBar.tsx`, `styles/motion.css`): extend those, don't add a second system.

## Stack
- Next.js 16 App Router with `output: 'export'`, React 19, Tailwind 4, deployed as Cloudflare Workers static assets.
- No Next server at runtime: no API routes, server actions or request-time RSC work. User state is in `localStorage`; HTML must match on first client render.
- No analysis logic in `apps/web`. It belongs in `packages/core`; the web app renders results.
- CSP hashes for inline scripts are generated at build. Don't add inline scripts casually.

## Look: Gilded Atlas
- Near-black surfaces, one gold accent (`--accent` #e3b341), constellation sky behind the page.
- Every colour, size, radius and font comes from `tokens.css`. No new hex values or one-off font sizes in components.
- Damage-type colours are validated data colours. Never retune them by eye.
- Data panels are opaque (`--data-fill`). Do not add `backdrop-filter` (removed for compositor cost).
- Effects have tiers (Full / Lite / Still) and a compact mode. New visuals must work in each and under reduced motion.
- Focus ring is `--focus-ring`; touch targets are `--tap-min`.

## Scope
- Look experiments and mockups go in `Demonad112/Endgame-app-designs` (static) unless asked to change the live site.

## Verify before calling UI work done
1. `npm run check` from the repo root.
2. `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid npm run build -w @poe2/web` (without the variable, import e2e specs, including B1, time out), then look at the changed pages in Playwright at 1440 and 390 wide. Check no horizontal scroll, long names, and empty/zero state.
3. Don't run `playwright test` unless the owner asks: GitHub checks run e2e. Above-the-fold changes need the PR's e2e check green.
4. Keep `data-testid` attributes; e2e tests anchor on them.
5. The full e2e suite must be green on the PR before merge. State anything not checked.
