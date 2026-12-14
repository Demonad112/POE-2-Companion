import { PROFILE_URL, expect, test } from './fixtures'

// PX11b: import-to-card timing. Mobile profile (4x CPU, ~1.6 Mbps / 165 ms) through CDP, as the PX11 harness.
// Local (Pixel 7 emulation, fixture proxy, workers=1): the character heading is visible 2.8-3.0 s after navigation.
// CI runners are slower under the same 4x CPU throttle: 3,748 and 3,810 ms on an unchanged app (#196). The limit is
// the CI worst plus ~18 % for runner noise (owner OK, 2026-11-16), so only a real regression fails. This is not the
// harness's card-paint time (0.8-1.1 s from the PX11 script, which uses a different clock).
//
// The CI smoke run leaves this spec out (`--grep-invert @perf`) and a step of its own runs it alone with one worker:
// sharing a 2-core runner with another test's worker pushed it to 5.4-6.5 s on commits with no app change (Dec 2026).
// A cold first attempt can be slow even alone (5.8 s locally, then 3.9 s on the retry), so retries take the best of
// three attempts: one slow sample no longer fails CI, but a real regression, slow on every attempt, still does.
const LIMIT_MS = 4_500

test.describe.configure({ retries: 2 })

test('import to build card stays under the budget on a throttled phone', { tag: '@perf' }, async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'mobile', 'CDP throttling is Chromium; one project is enough')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 165, downloadThroughput: 1_013_700, uploadThroughput: 168_750 })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

  await page.goto(`character/?import=${encodeURIComponent(PROFILE_URL)}`)
  await page.locator('[data-verdict-plate] .vp-who', { hasText: 'Main' }).first().waitFor({ timeout: 30_000 })
  const ms = await page.evaluate(() => Math.round(performance.now()))
  info.annotations.push({ type: 'import-to-card', description: `${ms} ms` })
  expect(ms, `import to card ${ms} ms`).toBeLessThan(LIMIT_MS)
})
