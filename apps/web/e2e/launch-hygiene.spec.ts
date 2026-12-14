import { expect, test } from './fixtures'

// Stage 1 launch hygiene: day-one status list, no poe.ninja in the home copy, no strip without NEXT_PUBLIC_LAUNCH_AT.

test('home lists what works on day one, with a text label per state', async ({ page, isMobile }) => {
  await page.goto('')
  // A3: the heading follows the patch story; the e2e build sets no NEXT_PUBLIC_LIVE_PATCH, so it runs before 1.0.
  const list = page.getByRole('region', { name: 'Getting ready for 1.0' })
  await expect(list).toBeVisible()
  await expect(list.locator('[data-status-note]')).toContainText('data until 1.0 launches')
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

test('home names one patch: the hero and the status list agree (A3)', async ({ page }) => {
  await page.goto('')
  const hero = page.locator('.hero-pill')
  const patch = (await hero.textContent())!.match(/Patch (\S+)/)![1]!
  await expect(page.locator('main')).toContainText(`Your ${patch} endgame guide`)
  await expect(page.locator('[data-status-note]')).toContainText(patch)
})
