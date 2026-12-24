import { expect, test } from './fixtures'

/** A page left open across a deploy: the chunks its links need are gone until it loads the new page. */
test.use({ serviceWorkers: 'block' })

const FELL_OVER = 'This page fell over'

test('a missing chunk reloads the page once instead of showing the error page', async ({ page, errors }) => {
  await page.goto('', { waitUntil: 'networkidle' })
  let documents = 0
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) documents++
  })
  await page.route(/\/_next\/static\/chunks\//, (route) => (documents ? route.continue() : route.fulfill({ status: 404, body: '' })))

  await page.locator('main a[href$="/checklist/"]').first().click()
  await expect.poll(() => documents, { timeout: 15_000 }).toBe(1)
  await expect(page).toHaveURL(/\/checklist\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: FELL_OVER })).toHaveCount(0)
  expect(documents).toBe(1)
  expect(errors.filter((e) => !/ChunkLoadError|Failed to load chunk/.test(e))).toEqual([])
  errors.length = 0
})

test('chunks that stay missing show the error page, with no second reload', async ({ page, errors }) => {
  await page.goto('', { waitUntil: 'networkidle' })
  // As if this build already had its reload.
  await page.evaluate(() => {
    const get = Storage.prototype.getItem
    Storage.prototype.getItem = function (key) {
      return key.startsWith('poe2-chunk-reload') ? '1' : get.call(this, key)
    }
  })
  let documents = 0
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) documents++
  })
  await page.route(/\/_next\/static\/chunks\//, (route) => route.fulfill({ status: 404, body: '' }))

  await page.locator('main a[href$="/checklist/"]').first().click()
  await expect(page.getByRole('heading', { name: FELL_OVER })).toBeVisible({ timeout: 15_000 })
  expect(documents).toBe(0)
  expect(errors.filter((e) => !/ChunkLoadError|Failed to load chunk/.test(e))).toEqual([])
  errors.length = 0
})
