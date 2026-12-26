import { expect, test } from './fixtures'

const deckCard = (id: string) => `[data-deck-card="${id}"]`

test('claiming a card lights it everywhere and survives a reload', async ({ page }) => {
  await page.goto('reliquary/')
  const count = page.locator('[data-lit-count]')
  await expect(count).toHaveText('0 / 26 claimed')
  await page.locator(deckCard('campaign-a1-crowbell')).getByRole('button', { name: /Claim card$/ }).click()
  await expect(count).toHaveText('1 / 26 claimed')
  await expect(page.locator('[data-inspector="campaign-a1-crowbell"] [data-inspector-state]')).toHaveText('Claimed')

  await page.reload()
  await expect(count).toHaveText('1 / 26 claimed')
  await expect(page.locator(deckCard('campaign-a1-crowbell')).getByRole('button', { name: /Mark missing$/ })).toBeVisible()
  // One save: the Campaign page shows the same tick.
  await page.goto('campaign/#campaign-a1-crowbell')
  await expect(page.locator('[data-campaign-step="campaign-a1-crowbell"]').getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')
})

test('a bonus is picked in the inspector and saved', async ({ page }) => {
  await page.goto('reliquary/#campaign-a3-venom-crypts')
  const inspector = page.locator('[data-inspector="campaign-a3-venom-crypts"]')
  await inspector.getByRole('button', { name: 'Claim card' }).click()
  const pick = inspector.getByRole('button', { name: /Stun Threshold/ })
  await pick.click()
  await expect(pick).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-extras]')).toContainText('Stun Threshold')
  await page.reload()
  await expect(pick).toHaveAttribute('aria-pressed', 'true')
})

test('Three Tattoos takes three picks and says they are permanent', async ({ page }) => {
  await page.goto('reliquary/#campaign-a4-tattoos')
  const inspector = page.locator('[data-inspector="campaign-a4-tattoos"]')
  await expect(inspector.getByRole('group')).toHaveCount(3)
  await expect(inspector.locator('[data-pick-note]')).toContainText('Permanent')
})

test('Claim all and Reset can each be undone', async ({ page }) => {
  await page.goto('reliquary/')
  const count = page.locator('[data-lit-count]')
  await page.locator(deckCard('campaign-a1-beira')).getByRole('button', { name: /Claim card$/ }).click()
  await page.getByRole('button', { name: 'Claim all' }).click()
  await expect(count).toHaveText('26 / 26 claimed')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(count).toHaveText('1 / 26 claimed')
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(count).toHaveText('0 / 26 claimed')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(count).toHaveText('1 / 26 claimed')
})

test('the filters narrow the deck, and a full hand never scrolls the page sideways', async ({ page, isMobile }) => {
  await page.goto('reliquary/')
  await page.getByRole('button', { name: 'Claim all' }).click()
  for (const width of isMobile ? [280, 390] : [1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const spread of ['Wide fan', 'Tight fan']) {
      await page.getByRole('button', { name: spread }).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    }
  }
  await page.getByRole('group', { name: 'Act' }).getByRole('button', { name: 'Act 6' }).click()
  await expect(page.locator('[data-deck-card]')).toHaveCount(2)
  await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'Missing' }).click()
  await expect(page.locator('[data-deck-empty]')).toBeVisible()
})
