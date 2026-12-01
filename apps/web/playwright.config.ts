import { defineConfig, devices } from '@playwright/test'

/**
 * Smoke tests against the static export in `out/` — build first
 * (`npm run build -w @poe2/web`), then `npm run e2e -w @poe2/web`.
 *
 * The base path mirrors next.config.ts: GitHub Actions builds under the repository name,
 * so the served site must live there too or every asset 404s.
 *
 * E2E_BASE_URL runs the same suite against a deployed site instead (the
 * post-deploy smoke run): no local server, and
 * the fixtures let that host through.
 */
const isCI = process.env.GITHUB_ACTIONS === 'true'
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? ''
const basePath = isCI && repo ? `/${repo}` : ''
const port = 4321
const deployed = process.env.E2E_BASE_URL

/** Optional: launch a specific Chromium binary instead of Playwright's own download. */
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  // A systemic break (every import failing) would otherwise sit out a 30 s timeout per test; stop early in CI.
  maxFailures: isCI ? 10 : undefined,
  // PX0: a missing visual baseline is written (CI uploads it) instead of failing; an existing one is compared.
  updateSnapshots: 'missing',
  // On the owner's Windows PC the default (half the cores = 4) starves the mobile project into 30 s timeouts.
  workers: process.platform === 'win32' ? 2 : undefined,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: deployed ?? `http://localhost:${port}${basePath}/`,
    // CI skips traces (about a fifth of the run); re-run a failing test locally to get one.
    trace: isCI ? 'off' : 'retain-on-failure',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: deployed
    ? undefined
    : {
        command: 'node e2e/serve.mjs',
        url: `http://localhost:${port}${basePath}/`,
        reuseExistingServer: !isCI,
        env: { E2E_BASE_PATH: basePath, E2E_PORT: String(port) },
      },
})
