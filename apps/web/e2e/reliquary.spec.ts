import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const binderCard = (page: Page, id: string) => page.locator(`[data-binder-card="${id}"]`).getByRole('button')
const count = (page: Page) => page.locator('[data-lit-count]')
const act = (page: Page, n: number) => page.getByRole('group', { name: 'Act' }).getByRole('button', { name: new RegExp(`^Act ${n} `) })

test('claiming the next card moves to the one after it, and survives a reload', async ({ page }) => {
  await page.goto('reliquary/')
  const next = page.locator('[data-next]')
  await expect(count(page)).toHaveText('0 of 26 claimed')
  await expect(next).toHaveAttribute('data-next', 'campaign-a1-beira')
  await page.getByRole('button', { name: 'Claim Beira' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Beira claimed' })).toBeVisible()
  await expect(next).toHaveAttribute('data-next', 'campaign-a1-crowbell')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(next).toHaveAttribute('data-next', 'campaign-a1-beira')
  await page.getByRole('button', { name: 'Claim Beira' }).click()
  await expect(count(page)).toHaveText('1 of 26 claimed')

  await page.reload()
  await expect(count(page)).toHaveText('1 of 26 claimed')
  // One save: the Campaign page shows the same tick.
  await page.goto('campaign/#campaign-a1-beira')
  await expect(page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')
})

test('a card with a bonus asks for the pick before it can be claimed', async ({ page }) => {
  await page.goto('reliquary/#campaign-a3-venom-crypts')
  const sheet = page.getByRole('dialog', { name: "Servi's Venom" })
  // Until a bonus is picked, the claim button turns the card to its picks.
  await sheet.getByRole('button', { name: 'Pick a bonus to claim' }).click()
  await sheet.getByRole('button', { name: /Stun Threshold/ }).click()
  await sheet.getByRole('button', { name: 'Claim card' }).click()
  await expect(sheet).toBeHidden()
  await page.reload()
  // Closing drops the link, so a reload doesn't open the card again.
  await expect(count(page)).toHaveText('1 of 26 claimed')
  await expect(sheet).toBeHidden()
  await act(page, 3).click()
  await binderCard(page, 'campaign-a3-venom-crypts').click()
  await sheet.getByRole('button', { name: 'How to get it' }).click()
  await expect(sheet.getByRole('button', { name: /Stun Threshold/ })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('Three Tattoos takes three picks and says they are permanent', async ({ page }) => {
  await page.goto('reliquary/#campaign-a4-tattoos')
  const sheet = page.getByRole('dialog', { name: 'Three Tattoos' })
  await sheet.getByRole('button', { name: 'Pick 3 bonuses to claim' }).click()
  await expect(sheet.getByRole('group')).toHaveCount(3)
  await expect(sheet.locator('[data-pick-note]')).toContainText('Permanent')
})

test('a card left behind in an earlier act is called out, and claiming it completes the act', async ({ page }) => {
  await page.goto('reliquary/')
  await page.getByRole('button', { name: 'Edit claimed cards' }).click()
  await page.getByRole('button', { name: 'Claim every card in Act 1' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Claim Kabala' }).click()
  await act(page, 1).click()
  await binderCard(page, 'campaign-a1-una-lute').click()
  await page.getByRole('button', { name: 'Mark as not claimed' }).click()
  await page.locator('[data-missed="1"]').click()
  await page.getByRole('dialog', { name: "Una's Lute" }).getByRole('button', { name: 'Claim card' }).click()
  const win = page.getByRole('dialog', { name: 'Act 1 complete' })
  await expect(win).toBeVisible()
  await win.getByRole('button', { name: 'Open Act 2' }).click()
  await expect(page.locator('[data-missed]')).toHaveCount(0)
})

test('Start over asks first and can be undone', async ({ page }) => {
  await page.goto('reliquary/')
  await page.getByRole('button', { name: 'Claim Beira' }).click()
  await act(page, 1).click()
  await page.getByRole('button', { name: 'Edit claimed cards' }).click()
  await page.getByRole('button', { name: 'Start over' }).click()
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(count(page)).toHaveText('0 of 26 claimed')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(count(page)).toHaveText('1 of 26 claimed')
})

test('a full binder never scrolls the page sideways', async ({ page, isMobile }) => {
  await page.goto('reliquary/')
  await page.getByRole('button', { name: 'Edit claimed cards' }).click()
  for (const n of [1, 2, 3, 4, 5, 6]) await page.getByRole('button', { name: `Claim every card in Act ${n}` }).click()
  await page.keyboard.press('Escape')
  await expect(count(page)).toHaveText('26 of 26 claimed')
  await expect(page.locator('[data-next="done"]')).toBeVisible()
  for (const width of isMobile ? [280, 390] : [1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const n of [4, 6]) {
      await act(page, n).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    }
  }
})

test('the card dialog keeps its button labels inside the buttons on narrow phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone width only')
  await page.goto('reliquary/')
  await page.getByRole('button', { name: 'Claim Beira' }).click()
  await act(page, 1).click()
  await binderCard(page, 'campaign-a1-beira').click()
  const bar = page.locator('.card-view-bar')
  await expect(bar.getByText('Claimed')).toBeVisible()
  const spilled = () =>
    bar.locator('.btn').evaluateAll((els) =>
      els.filter((el) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        const [text, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()]
        return text.left < box.left + 1 || text.right > box.right - 1 || text.bottom > box.bottom
      }).map((el) => el.textContent),
    )
  for (const width of [280, 320]) {
    await page.setViewportSize({ width, height: 740 })
    expect(await spilled(), `claimed, ${width}px`).toEqual([])
  }
})

test('the hand holds every claimed card: the arrow keys raise them one by one, and Enter opens the raised one', async ({ page }) => {
  await page.goto('reliquary/')
  await page.getByRole('button', { name: 'Edit claimed cards' }).click()
  for (const n of [1, 2, 3]) await page.getByRole('button', { name: `Claim every card in Act ${n}` }).click()
  await page.keyboard.press('Escape')
  await expect(count(page)).toHaveText('14 of 26 claimed')
  await page.reload()
  const hand = page.getByRole('region', { name: 'Your claimed cards' })
  const cards = hand.getByRole('list', { name: 'Claimed cards, newest last' }).getByRole('button')
  await expect(cards).toHaveCount(14)
  await expect(hand).toContainText('Sacrificial Heart')
  await cards.last().focus()
  await page.keyboard.press('ArrowLeft')
  await expect(hand).toContainText('Blackjaw')
  await expect(cards.nth(12)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Blackjaw' })).toBeVisible()
})
