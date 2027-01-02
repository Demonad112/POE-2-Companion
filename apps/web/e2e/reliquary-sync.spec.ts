import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const VENOM = 'campaign-a3-venom-crypts'

/** Home, Reliquary and Campaign each show this count and these four totals (Points, Spirit, Life, Resistances). Home leaves out the ones still at 0. */
async function expectEverywhere(page: Page, lit: number, totals: string[]) {
  await page.goto('')
  const peek = page.getByTestId('reliquary-peek')
  await expect(peek).toContainText(`${lit} / 26`)
  await expect(peek.locator('dd')).toHaveText(totals.filter((t) => t !== '0'))
  await page.goto('reliquary/')
  await expect(page.locator('[data-lit-count]')).toHaveText(`${lit} of 26 claimed`)
  await page.getByRole('button', { name: 'Edit claimed cards' }).click()
  await expect(page.getByRole('dialog').locator('[data-total] strong')).toHaveText(totals)
  await page.goto('campaign/')
  await expect(page.locator('[data-share-count]')).toContainText(`${lit} of 26 cards`)
  // Campaign's box is one line, with no totals, until there is a card.
  await expect(page.locator('[data-share-total] dd')).toHaveText(lit ? totals : [])
}

test('one save: a tick on Campaign or the Reliquary changes the count, totals and cards on all three pages', async ({ page }) => {
  await expectEverywhere(page, 0, ['0', '0', '0', '0'])

  // We are on Campaign now: tick a reward there.
  const beira = page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /^Done:/ })
  await beira.click()
  await expect(beira).toHaveAttribute('aria-pressed', 'true')
  await expectEverywhere(page, 1, ['0', '0', '0', 'Cold +10%'])

  // Claim a choice card on the Reliquary and pick its bonus.
  await page.goto(`reliquary/#${VENOM}`)
  const sheet = page.getByRole('dialog', { name: "Servi's Venom" })
  await sheet.getByRole('button', { name: 'Pick a bonus to claim' }).click()
  await sheet.getByRole('button', { name: /Stun Threshold/ }).click()
  await expect(sheet).toContainText('+25% Stun Threshold')
  await sheet.getByRole('button', { name: 'Claim card' }).click()
  await expect(sheet).toBeHidden()
  // Load another page first: a hash jump on this one can be rewritten away by the router after the sheet closes.
  await page.goto('')
  await page.goto('reliquary/#campaign-a1-crowbell')
  const crowbell = page.getByRole('dialog', { name: 'The Crowbell' })
  await crowbell.getByRole('button', { name: 'Claim card' }).click()
  await expect(crowbell).toBeHidden()
  await expectEverywhere(page, 3, ['+2', '0', '0', 'Cold +10%'])

  // The pick shows on Home's card and on the Campaign row.
  await page.goto('')
  await expect(page.getByTestId('reliquary-peek').getByRole('img', { name: /^Servi's Venom: .*Stun Threshold/ })).toBeVisible()
  await page.goto(`campaign/#${VENOM}`)
  await expect(page.locator(`[data-campaign-step="${VENOM}"] [data-reward-badge]`)).toHaveText('+25% Stun Threshold')

  // Unticking on Campaign takes the card out everywhere.
  // Its act is behind the next reward's, so the link opens it.
  await page.goto('campaign/#campaign-a1-beira')
  await beira.click()
  await expect(beira).toHaveAttribute('aria-pressed', 'false')
  await expectEverywhere(page, 2, ['+2', '0', '0', '0'])
})
