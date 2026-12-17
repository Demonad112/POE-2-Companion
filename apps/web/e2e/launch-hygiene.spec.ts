import { expect, test } from './fixtures'
import dataVersion from '../../../packages/data/generated/version.json'

// Stage 1 launch hygiene: day-one status list, no poe.ninja in the home copy, no strip without NEXT_PUBLIC_LAUNCH_AT.

test('home lists what works on day one, with a text label per state', async ({ page, isMobile }) => {
  await page.goto('')
  const list = page.getByRole('region', { name: 'What works right now' })
  await expect(list).toBeVisible()
  if (isMobile) {
    await expect(list.getByRole('link', { name: 'See the list' })).toBeVisible()
  } else {
    // F1: the shipped data is 1.0, so the import and game-data rows read Ready, not Limited/Pending.
    await expect(list.getByRole('link', { name: /Passive tree, items and gem data/ })).toContainText('Ready')
    await expect(list.getByRole('link', { name: /Paste a Path of Building code/ })).toContainText('Ready')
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
  // The CI build uses the shipped data as its live patch.
  const patch = dataVersion.gameVersion
  await expect(page.locator('header .badge')).toContainText(patch)
  await expect(page.locator('main')).toContainText(`Your ${patch} endgame guide`)
  const list = page.getByRole('region', { name: 'What works right now' })
  await expect(list).toBeVisible()
  await expect(list.locator('[data-status-note]')).toHaveCount(0)
})
