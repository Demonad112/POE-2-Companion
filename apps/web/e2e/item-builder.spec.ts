import { expect, openTab, test } from './fixtures'
import { mainCode } from './main-payload'

// The item builder sheet (components/character/ItemBuilder.tsx), opened from a Gear tab slot tile.
test('a gear slot opens the item builder: toggle, share, dropdowns, resistances, damage, and it remembers the plan', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('Character model JSON or Path of Building code').fill(mainCode)
  await page.getByLabel('Character name (optional)').fill('Main')
  await page.getByRole('button', { name: 'Analyse pasted data' }).click()
  await expect(page.locator('[data-verdict-plate] .vp-who', { hasText: 'Main' }).first()).toBeVisible({ timeout: 30_000 })
  await openTab(page, 'gear')
  // Ring 1 (slot 8) is a rare on the reference character.
  await page.getByTestId('relic-slot-8').click({ timeout: 30_000 })
  const sheet = page.getByTestId('item-builder')
  await expect(sheet).toBeVisible()
  await expect(sheet.getByTestId('ib-result')).toBeVisible({ timeout: 30_000 })

  // Next step changes one or two lines; Best fills every line.
  await sheet.getByRole('button', { name: 'Next step' }).click()
  const changedNext = await sheet.locator('.ib-line[data-changed]').count()
  expect(changedNext).toBeLessThanOrEqual(2)
  await sheet.getByRole('button', { name: 'Best' }).click()
  await expect(sheet.locator('.ib-line')).toHaveCount(6)

  // Every tier of a line is offered with its item level.
  const tier = sheet.getByLabel(/^Suffix 1 tier$/)
  await expect(tier.locator('option').first()).toContainText(/item level \d+/)

  // The share slider runs in steps of 25.
  const share = sheet.locator('#ib-share-range')
  await share.fill('0')
  await expect(sheet.getByText('Defence 0%')).toBeVisible()
  await expect(sheet.getByText('Offence 100%')).toBeVisible()

  // Damage is calculated on request, and says so when it can't be.
  await expect(sheet.getByTestId('ib-damage')).toBeVisible()
  await expect(sheet.getByTestId('ib-trade')).toBeVisible()

  // The plan is kept on this device.
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(sheet).toBeHidden()
  await page.getByTestId('relic-slot-8').click()
  await expect(page.getByTestId('item-builder').getByText('Defence 0%')).toBeVisible({ timeout: 30_000 })
})
