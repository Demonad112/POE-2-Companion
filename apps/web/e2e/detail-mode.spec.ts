import { expect, test } from './fixtures'

/** Basic/Pro guide detail: Basic by default; the switch (page and Menu) changes the reference block and survives a reload. */
test('Basic/Pro switch changes the loot-filter block and persists', async ({ page }) => {
  await page.goto('start/')
  const ref = page.locator('[data-detail-ref]')
  await expect(ref).toContainText('Pick one before Act 1.')
  await expect(page.getByRole('link', { name: 'Follow NeverSink Semi-Strict' })).toHaveAttribute('href', 'https://pathofexile2.com/en/item-filter/ER174xSj')
  await expect(page.getByRole('link', { name: 'Customize in FilterBlade' })).toHaveAttribute('href', 'https://www.filterblade.xyz/?game=Poe2')
  const toggle = page.getByRole('main').getByRole('group', { name: 'Guide detail' })
  const pro = toggle.getByRole('button', { name: 'Pro' })
  await expect(toggle.getByRole('button', { name: 'Basic' })).toHaveAttribute('aria-pressed', 'true')
  expect((await pro.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  await pro.click()
  await expect(pro).toHaveAttribute('aria-pressed', 'true')
  await expect(ref).toContainText('rule list the game applies')
  await expect(page.getByText(/Re-sync after a filter update/)).toBeVisible()

  await page.reload()
  await expect(ref).toContainText('rule list the game applies')

  // The header Menu holds the same switch.
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Menu' }).click()
  const menu = page.getByRole('region', { name: 'What changed' }).getByRole('group', { name: 'Guide detail' })
  await menu.getByRole('button', { name: 'Basic' }).click()
  await expect(ref).toContainText('Pick one before Act 1.')
  await page.reload()
  await expect(ref).toContainText('Pick one before Act 1.')
})

test('Basic/Pro carries across Start and Builds', async ({ page }) => {
  await page.goto('start/')
  const toggle = page.getByRole('main').getByRole('group', { name: 'Guide detail' })
  const buildIntro = page.locator('section[aria-labelledby="s2"]')
  await expect(buildIntro).toContainText('Follow the setup for your level.')

  await toggle.getByRole('button', { name: 'Pro' }).click()
  await expect(buildIntro).toContainText('creator guides with campaign progression')

  await page.goto('builds/')
  await expect(page.getByTestId('build-evidence-note').first()).toBeVisible()

  await page.reload()
  await expect(page.getByTestId('build-evidence-note').first()).toBeVisible()

  await page.goto('start/')
  await toggle.getByRole('button', { name: 'Basic' }).click()
  await expect(toggle.getByRole('button', { name: 'Basic' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('builds/')
  await expect(page.getByTestId('build-evidence-note')).toHaveCount(0)
})
