import { expect, test } from './fixtures'

test('F9: Try an example character loads and renders the verdict plate', async ({ page }) => {
  await page.goto('character/')
  await page.getByRole('button', { name: 'Try an example character' }).click()
  await expect(page.locator('[data-verdict-plate]')).toBeVisible({ timeout: 30_000 })
})
