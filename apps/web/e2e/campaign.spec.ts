import { expect, test } from './fixtures'

test('campaign shows the 1.0 rewards and the Act 5 route, and progress persists', async ({ page }) => {
  await page.goto('campaign/')
  await expect(page.locator('[data-campaign-banner]')).toContainText('Checked against 1.0 guides')
  await expect(page.locator('[data-checkpoint]')).toHaveCount(3)
  await expect(page.locator('[data-checkpoint="level"]')).toContainText('Filled after a live run')
  await expect(page.locator('[data-checkpoint="resistance"]')).toContainText('Cold Resistance')
  const first = page.locator('[data-campaign-step]').first()
  await first.getByRole('button', { name: /^Done:/ }).click()
  await page.reload()
  await expect(page.locator('[data-campaign-step]').first().getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')

  const acts = page.getByRole('navigation', { name: 'Acts' })
  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(acts.getByRole('button', { name: /Act 5/ })).toContainText('New in 1.0')
  await expect(page.locator('[data-campaign-step]')).toHaveCount(18)
  await expect(page.locator('[data-act-placeholder]')).toHaveCount(0)
  await acts.getByRole('button', { name: /Act 3/ }).click()
  await expect(page.locator('[data-act-tips]')).toBeVisible()
  await expect(page.locator('[data-act-mistake]')).toBeVisible()
})
