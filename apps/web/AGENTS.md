# apps/web

## Cloudflare Worker

- **Cloudflare Worker** (`apps/web/worker`, config `apps/web/wrangler.jsonc`): serves the static assets and only handles `/api/shares`, `/character/<id>` short links, the `/api/err` error beacon, the `/api/pob-link` build-site proxy, 404s, and a daily cron that purges expired shares and old counts. Uses D1 (`poe2-shares`, binding `DB`) and optional KV (`CACHE`); migrations are in `apps/web/migrations`; the Workers Builds deploy command applies them to production before `wrangler deploy`, and the preview DB `poe2-shares-preview` gets each new migration by hand (README "Build and deploy"). Deployed by Workers Builds from `main`; check Worker changes with `npx wrangler deploy --dry-run --config apps/web/wrangler.jsonc`.

## E2E gotchas

CI runs e2e. Don't run it from a coding agent unless the owner asks (root `AGENTS.md`, PR Workflow); the notes below are for when they do.

- E2E import specs need the build made with `NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid` (as CI does); without it, poe.ninja import is disabled and those specs time out.
- If Playwright can't find its browser build, point it at an installed Chromium with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome` (read by `playwright.config.ts`).
- The e2e suite is long (~300 tests across `mobile` and `desktop` projects) and CI runs it on every PR that changes code. A requested local run goes in the background.
- CI runs e2e in 4 shards with `fail-fast`: one failing shard cancels the others. Debug the `failure` shard; `cancelled` ones say nothing.

## E2E Test Conventions

- Do not anchor e2e waits on visual heading elements like the character-name heading. Use stable `data-testid` selectors instead.
- After any UI change above the fold (headers, plates, banners), the phone above-the-fold tests must be green on the PR's e2e check before merging: `e2e/home.spec.ts` (E1) and `e2e/character.spec.ts` (B1) on the `mobile` project.
