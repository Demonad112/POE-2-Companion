import { expect, test } from './fixtures'

// Stage 1 launch hygiene: day-one status list, no poe.ninja in the home copy, no strip without NEXT_PUBLIC_LAUNCH_AT.

test('home lists what works on day one, with a text label per state', async ({ page, isMobile }) => {
  await page.goto('')
  const list = page.getByRole('region', { name: 'What works on day one' })
  await expect(list).toBeVisible()
  if (isMobile) {
    await expect(list.getByRole('link', { name: 'See the list' })).toBeVisible()
  } else {
    await expect(list.getByText('Pending').first()).toBeVisible()
    await expect(list.getByText('0.5 reference').first()).toBeVisible()
  }
})

test('home copy no longer names poe.ninja, and the launch strip is absent when the variable is unset', async ({ page }) => {
  await page.goto('')
  await expect(page.locator('main')).not.toContainText(/poe\.ninja/i)
  await expect(page.locator('[data-launch-strip]')).toHaveCount(0)
})

test("What's new carries the same status list", async ({ page }) => {
  await page.goto('whats-new/')
  await expect(page.getByRole('region', { name: 'What works right now' })).toBeVisible()
})
