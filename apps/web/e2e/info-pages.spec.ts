import { expect, test } from './fixtures'

// U9: the About the data page (/methodology/), and the two ways in (search, patch menu).

test('About the data has its index and anchored sections, and a section link copies', async ({ page, context, browserName }) => {
  await page.goto('methodology/')
  await expect(page.getByRole('heading', { level: 1, name: /About the data/ })).toBeVisible()
  const index = page.getByRole('navigation', { name: 'On this page' })
  await expect(index.getByRole('link')).toHaveCount(12)
  await index.getByRole('link', { name: 'EHP' }).click()
  await expect(page).toHaveURL(/#ehp$/)
  await expect(page.locator('#ehp-title')).toBeInViewport()

  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: /Copy link to How the grade is formed/ }).click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toMatch(/\/methodology\/?#grade$/)
})

test('the latest changes show, and older ones open for a link into the fold', async ({ page }) => {
  await page.goto('methodology/')
  const latest = page.locator('#latest-changes [data-changelog] > li time')
  const dates = await latest.allTextContents()
  expect(dates.length).toBeGreaterThan(0)
  expect([...dates].sort().reverse()).toEqual(dates)
  const fold = page.locator('#older-changes')
  await expect(fold).not.toHaveAttribute('open')
  const oldest = fold.locator('[data-changelog] > li[id]').last()
  const id = await oldest.getAttribute('id')
  await page.goto(`methodology/#${id}`)
  await page.reload()
  await expect(fold).toHaveAttribute('open')
  await expect(oldest).toBeInViewport()
})

test('the patch menu links to every change', async ({ page }) => {
  await page.goto('')
  await page.waitForLoadState('networkidle')
  await page.locator('[data-patch-badge] button').click()
  await page.getByRole('link', { name: /See all changes/ }).click()
  await expect(page).toHaveURL(/methodology\/?#latest-changes$/)
  await expect(page.locator('#latest-changes-title')).toBeInViewport()
})

for (const [query, title, url] of [
  ['About the data', 'About the data', /methodology\/?#methodology/],
  ["What's new", 'About the data: Latest changes', /methodology\/?#latest-changes/],
] as const) {
  test(`Ctrl K finds ${query}`, async ({ page }) => {
    await page.goto('')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.getByPlaceholder(/Search steps/).fill(query)
    await page.getByRole('dialog').getByText(title, { exact: true }).first().click()
    await expect(page).toHaveURL(url)
  })
}
