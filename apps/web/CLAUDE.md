# apps/web

## E2E gotchas

- E2E import specs need the build made with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` (as CI does); without it, poe.ninja import is disabled and those specs time out.
- If Playwright can't find its browser build, point it at an installed Chromium with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome` (read by `playwright.config.ts`).
- The e2e suite is long (~300 tests across `mobile` and `desktop` projects); run it in the background.

## E2E Test Conventions

- Do not anchor e2e waits on visual heading elements like the character-name heading. Use stable `data-testid` selectors instead.
- After any UI change above the fold (headers, plates, banners), run the phone-viewport above-the-fold test before pushing.
