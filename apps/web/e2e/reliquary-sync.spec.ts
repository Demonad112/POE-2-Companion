import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const VENOM = 'campaign-a3-venom-crypts'

/** Home, Reliquary and Campaign each show this count and these four totals (Points, Spirit, Life, Resistances). */
async function expectEverywhere(page: Page, lit: number, totals: string[]) {
  await page.goto('')
  const peek = page.getByTestId('reliquary-peek')
  await expect(peek).toContainText(`${lit} / 26`)
  await expect(peek.locator('dd')).toHaveText(totals)
  await page.goto('reliquary/')
  await expect(page.locator('[data-lit-count]')).toHaveText(`${lit} / 26 claimed`)
  await expect(page.locator('[data-total] strong')).toHaveText(totals)
  await page.goto('campaign/')
  await expect(page.locator('[data-share-count]')).toContainText(`${lit} / 26 lit`)
  await expect(page.locator('[data-share-total] dd')).toHaveText(totals)
}

test('one save: a tick on Campaign or the Reliquary changes the count, totals and cards on all three pages', async ({ page }) => {
  await expectEverywhere(page, 0, ['0', '0', '0', '0'])

  // We are on Campaign now: tick a reward there.
  const beira = page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /^Done:/ })
  await beira.click()
  await expectEverywhere(page, 1, ['0', '0', '0', 'Cold +10%'])

  // Claim a choice card on the Reliquary and pick its bonus.
  await page.goto(`reliquary/#${VENOM}`)
  const inspector = page.locator(`[data-inspector="${VENOM}"]`)
  await inspector.getByRole('button', { name: 'Claim card' }).click()
  await inspector.getByRole('button', { name: /Stun Threshold/ }).click()
  await expect(inspector.locator('.rlq-inspector-reward')).toHaveText('+25% Stun Threshold')
  await page.locator('[data-deck-card="campaign-a1-crowbell"]').getByRole('button', { name: /Claim card$/ }).click()
  await expectEverywhere(page, 3, ['+2', '0', '0', 'Cold +10%'])

  // The pick shows on Home's card and on the Campaign row.
  await page.goto('')
  await expect(page.getByTestId('reliquary-peek').getByRole('img', { name: /^Servi's Venom: .*Stun Threshold/ })).toBeVisible()
  await page.goto(`campaign/#${VENOM}`)
  await expect(page.locator(`[data-campaign-step="${VENOM}"]`).getByRole('button', { name: /Stun Threshold/ })).toHaveAttribute('aria-pressed', 'true')

  // Unticking on Campaign takes the card out everywhere.
  await page.goto('campaign/')
  await beira.click()
  await expectEverywhere(page, 2, ['+2', '0', '0', '0'])
})
