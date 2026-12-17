import { expect, test } from './fixtures'

// F4: offline, a page this device hasn't saved opens the offline page at its own address, with links to the saved
// pages. It used to get Home's HTML under /atlas/ with no word that the device was offline.
// The site skips registering its worker on localhost (components/ServiceWorker.tsx), so the test registers it.
test('an unsaved page offline shows the offline page, not Home', async ({ page, context }) => {
  await page.goto('')
  const scope = new URL('./', page.url()).pathname
  await page.evaluate(async (scope) => {
    await navigator.serviceWorker.register(`${scope}sw.js?v=e2e&b=e2e`, { scope })
    await navigator.serviceWorker.ready
  }, scope)
  // activate claims open pages, so Home is now controlled and its install cached Home and the offline page.
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)

  await context.setOffline(true)
  try {
    await page.goto('atlas/')
    const offline = page.locator('[data-offline-page]')
    await expect(offline).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("You're offline")
    expect(new URL(page.url()).pathname).toBe(`${scope}atlas/`)
    // Home is saved, so it's offered; the offline page itself isn't.
    const saved = page.locator('[data-saved-pages] a')
    await expect(saved.filter({ hasText: 'Home' })).toHaveAttribute('href', new URL(scope, page.url()).href)
    await expect(saved.filter({ hasText: /offline/i })).toHaveCount(0)
    // None of Home's own content under /atlas/.
    await expect(page.locator('header .badge')).toHaveCount(0)
  } finally {
    await context.setOffline(false)
  }
})
