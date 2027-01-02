---
paths:
  - "apps/web/**"
---

# Lessons: the website

- (2027-01-02, #276) Saving progress is async: an e2e spec waits for the saved state (such as `aria-pressed`) before it leaves the page, and loads another page before a same-page hash link once a sheet has closed. Check: apps/web/e2e/reliquary-sync.spec.ts
- (2026-12-29, #255) An e2e wait names something that stays: a heading only the loading state shows makes a test that passes or fails by timing. On trial.
- (2026-12-28, #149) Measure speed on the deployed preview, three runs each: a gain on a local build didn't hold there. On trial.
- (2026-12-27, #207) Use a radius token, not bare `rounded`, which skips them. Check: apps/web/test/characterStyle.test.ts
- (2026-12-27, #206) A pinned-figure test compares core's answer alone. A fallback to the page's own text can't fail. Check: apps/web/test/buildFigures.test.ts
- (2026-12-27, #205) Text about a sample build goes through `useSay`, or it says "your". Check: apps/web/e2e/reference-slot.spec.ts
- (2026-12-27, #197) Font sizes come from the type scale. Check: apps/web/test/typeScale.test.ts
- (2026-12-27, #197) An e2e spec never imports core at the top, directly or through `src`: it breaks sheet.spec.ts. Use `await import('@poe2/core')`. Check: apps/web/test/e2eImports.test.ts
- (2027-01-02, #279) CI's web build sets `basePath` (`GITHUB_ACTIONS=true`), adding ~0.1 KB gzip per route over a local build; run `npm run js-budget -w @poe2/web -- --update` after a CI-style build when intentional growth nears the cap. Check: apps/web/js-budget.json
