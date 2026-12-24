import { expect, test } from './fixtures'

test('F9: Try an example character loads and renders the verdict plate', async ({ page }) => {
  await page.goto('character/')
  await page.getByRole('button', { name: 'Try an example character' }).click()
  await expect(page.locator('[data-verdict-plate]')).toBeVisible({ timeout: 30_000 })
  // A code carries no name, and the example is the level 90 Oracle: a build with real fixes to show.
  await expect(page.locator('[data-verdict-plate] .vp-who').first()).toContainText('Your character')
  await expect(page.locator('[data-verdict-plate] .vp-who').first()).toContainText('Level 90')
})
