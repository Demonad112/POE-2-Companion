import { expect, test } from './fixtures'
import dataVersion from '../../../packages/data/generated/version.json'

// Stage 1 launch hygiene: day-one status list, no poe.ninja in the home copy, no strip without NEXT_PUBLIC_LAUNCH_AT.

test('home lists what works on day one, with a text label per state', async ({ page, isMobile }) => {
  await page.goto('')
  const list = page.getByRole('region', { name: 'What works right now' })
  await expect(list).toBeVisible()
  const versions = list.getByTestId('release-versions')
  await expect(versions).toContainText('1.0.0c Hotfix 5')
  await expect(versions).toContainText(`${dataVersion.gameVersion} · Extracted ${dataVersion.extractedAt}`)
  await expect(versions).toContainText(`PoB2 ${dataVersion.pobVersion} · pob-calc-v`)
  if (isMobile) {
    await expect(list.getByRole('link', { name: 'See the list' })).toBeVisible()
  } else {
    // "Partial" only where something a player uses is missing: starter guides still in progress, not the paste box.
    await expect(list.getByRole('link', { name: /Build guides and snapshots/ })).toContainText('Partial')
    await expect(list.getByRole('link', { name: /Paste a Path of Building code/ })).not.toContainText('Partial')
    await expect(list.getByRole('listitem').filter({ hasText: 'Farm planner' })).toHaveCount(0)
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
