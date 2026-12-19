import { expect, test } from './fixtures'

/** Basic/Pro guide detail: Basic by default; the switch (page and Menu) changes the reference block and survives a reload. */
test('Basic/Pro switch changes the loot-filter block and persists', async ({ page }) => {
  await page.goto('start/')
  const ref = page.locator('[data-detail-ref]')
  await expect(ref).toContainText('Pick one before Act 1.')
  const toggle = page.getByRole('main').getByRole('group', { name: 'Guide detail' })
  const pro = toggle.getByRole('button', { name: 'Pro' })
  await expect(toggle.getByRole('button', { name: 'Basic' })).toHaveAttribute('aria-pressed', 'true')
  expect((await pro.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  await pro.click()
  await expect(pro).toHaveAttribute('aria-pressed', 'true')
  await expect(ref).toContainText('rule list the game applies')
  await expect(page.getByText('Re-sync after a filter update')).toBeVisible()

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
