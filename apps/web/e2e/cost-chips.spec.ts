import { ownCode } from './main-payload'
import { expect, openTab, test } from './fixtures'

/**
 * B3: each next step carries a cost chip read from core (`NextStep.cost`, from the finding's `cost.kind`): Free,
 * Passive, Gear or Currency. A step nothing prices (a weak-hit tip, or a finding whose cost is unknown) has none.
 */
test('next steps show cost chips from core on the reference build (pob2-own)', async ({ page }) => {
  await page.goto('character/')
  await page.getByRole('button', { name: 'My own config', exact: true }).click()
  await page.getByLabel('PoB code, build link or character JSON').fill(ownCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await openTab(page, 'overview')
  const steps = page.locator('[data-next-steps]:not([data-pending]) li[data-step-area]')
  await expect(steps.first()).toBeVisible({ timeout: 30_000 })
  const chips = page.locator('[data-next-steps] [data-cost]')
  expect(await chips.count()).toBeGreaterThan(0)
  for (const text of await chips.allTextContents()) expect(text).toMatch(/^Cost: (Free|Passive|Gear|Currency)$/)
  // The physical weak-hit tip has no single finding behind it: no chip, never "unknown".
  const weak = steps.filter({ hasText: 'Survive bigger physical hits' })
  if (await weak.count()) await expect(weak.locator('[data-cost]')).toHaveCount(0)
  await expect(page.locator('[data-next-steps]')).not.toContainText(/unknown|Cost unclear/i)
})
