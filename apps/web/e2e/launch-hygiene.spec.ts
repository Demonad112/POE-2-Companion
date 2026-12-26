import { expect, test } from './fixtures'
import dataVersion from '../../../packages/data/generated/version.json'

// Stage 1 launch hygiene: status list on About the data, no poe.ninja in the home copy, no strip without NEXT_PUBLIC_LAUNCH_AT.

test('the status list on About the data says what works, with a text label per state', async ({ page }) => {
  await page.goto('methodology/')
  const list = page.getByRole('region', { name: 'What works right now' })
  await expect(list).toBeVisible()
  const versions = list.getByTestId('release-versions')
  await expect(versions).toContainText('1.0.0c Hotfix 5')
  await expect(versions).toContainText(`${dataVersion.gameVersion} · Extracted ${dataVersion.extractedAt}`)
  await expect(versions).toContainText(`PoB2 ${dataVersion.pobVersion} · pob-calc-v`)
  await expect(list.getByRole('link', { name: /Paste a Path of Building code/ })).not.toContainText('Partial')
  // Hidden pages have no row.
  for (const name of ['Farm planner', 'Build guides and snapshots']) await expect(list.getByRole('listitem').filter({ hasText: name })).toHaveCount(0)
  await expect(list.locator('a[href*="/start"], a[href*="/builds"]')).toHaveCount(0)
  // Quiet: state words without chip frames.
  await expect(list.locator('.chip')).toHaveCount(0)
  expect(await list.locator('.ds-state[data-state]').first().evaluate((el) => getComputedStyle(el).textTransform)).toBe('none')
})

test('home copy no longer names poe.ninja, and the launch strip is absent when the variable is unset', async ({ page }) => {
  await page.goto('')
  await expect(page.locator('main')).not.toContainText(/poe\.ninja/i)
  await expect(page.locator('[data-launch-strip]')).toHaveCount(0)
})

test('home names one patch: the hero and the badge agree, with no status list (A3)', async ({ page }) => {
  await page.goto('')
  // The CI build uses the shipped data as its live patch.
  const patch = dataVersion.gameVersion
  await expect(page.locator('header .badge')).toContainText(patch)
  await expect(page.locator('main')).toContainText(`Your ${patch} endgame guide`)
  await expect(page.getByRole('region', { name: 'What works right now' })).toHaveCount(0)
})
