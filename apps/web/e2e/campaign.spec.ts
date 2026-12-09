import { expect, test } from './fixtures'

test('campaign shows unverified Acts 1-4 and placeholder Acts 5-6, and progress persists', async ({ page }) => {
  await page.goto('campaign/')
  await expect(page.locator('[data-campaign-banner]')).toContainText('Unverified drafts')
  await expect(page.locator('[data-checkpoint]')).toHaveCount(3)
  await expect(page.locator('[data-checkpoint="level"]')).toContainText('Filled after a live run')
  const first = page.locator('[data-campaign-step]').first()
  await expect(first).toContainText('Unverified')
  await first.getByRole('button', { name: /^Done:/ }).click()
  await page.reload()
  await expect(page.locator('[data-campaign-step]').first().getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')

  const acts = page.getByRole('navigation', { name: 'Acts' })
  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(page.locator('[data-act-placeholder]')).toContainText('Filled after a live run')
  await expect(acts.getByRole('button', { name: /Act 5/ })).toContainText('New in 1.0')
  await acts.getByRole('button', { name: /Act 3/ }).click()
  await expect(page.locator('[data-act-mistake]')).toBeVisible()
})
