import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { campaignActs, isRewardStep } from '../src/data/campaign'

/** League quests are folded to one line under the act. */
async function openLeague(page: Page) {
  await page.locator('[data-league-quests] > summary').click()
}

/** The full reward totals are folded to one line under the act, on every width. */
async function openTotals(tracker: Locator) {
  await tracker.getByRole('button', { name: /^Permanent rewards/ }).click()
}

test('campaign shows the 1.0 rewards, with the Act 5 route folded under them, and progress persists', async ({ page }) => {
  await page.goto('campaign/')
  await expect(page.locator('[data-campaign-banner]')).toContainText('Checked against 1.0 guides')
  // A checkpoint with nothing to say (the level target) has no card.
  await expect(page.locator('[data-checkpoint]')).toHaveCount(2)
  await expect(page.locator('[data-checkpoint="level"]')).toHaveCount(0)
  await expect(page.locator('[data-checkpoint="resistance"]')).toContainText('Cold Resistance')
  const first = page.locator('[data-campaign-step]').first()
  await first.getByRole('button', { name: /^Done:/ }).click()
  await expect(first.getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.locator('[data-campaign-step]').first().getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')

  const acts = page.getByRole('navigation', { name: 'Acts' })
  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(page.getByRole('region', { name: 'Act 5 notes' })).toContainText('New in 1.0')
  // Reward cards only, as in Acts 1 to 4: the route is closed under them, and the league rows are counted separately.
  await expect(page.locator('.reward-row')).toHaveCount(4)
  await expect(page.locator('[data-act-route]')).not.toHaveAttribute('open')
  await expect(page.locator('[data-act-route] [data-campaign-step]').first()).toBeHidden()
  await expect(page.locator('[data-act-placeholder]')).toHaveCount(0)
  await acts.getByRole('button', { name: /Act 3/ }).click()
  await expect(page.locator('[data-act-tips]')).toBeVisible()
  await expect(page.locator('[data-act-mistake]')).toBeVisible()
})

test('reward tracker sums ticked rewards, and steps show zone, reward and choice badges', async ({ page }) => {
  await page.goto('campaign/')
  const tracker = page.locator('[data-reward-tracker]')
  await openTotals(tracker)
  const points = tracker.getByRole('progressbar', { name: 'Weapon set points' })
  await expect(points).toHaveAttribute('aria-valuenow', '0')
  // Confirmed rows only; Doryani's +2 was confirmed by three 1.0 guides.
  await expect(points).toHaveAttribute('aria-valuemax', '24')
  await expect(tracker.getByRole('progressbar', { name: 'Spirit' })).toHaveAttribute('aria-valuemax', '100')

  const crowbell = page.locator('[data-campaign-step="campaign-a1-crowbell"]')
  await expect(crowbell.locator('[data-reward-badge]')).toContainText('+2 weapon set points')
  await expect(crowbell.locator('[data-step-zone]')).toContainText('The Hunting Grounds')
  await crowbell.getByRole('button', { name: /^Done:/ }).click()
  await page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /^Done:/ }).click()
  await expect(points).toHaveAttribute('aria-valuenow', '2')
  await expect(tracker.locator('[data-reward-stat="cold"]')).toContainText('+10%')

  await page.reload()
  await openTotals(tracker)
  await expect(points).toHaveAttribute('aria-valuenow', '2')
  await expect(page.getByRole('navigation', { name: 'Acts' }).getByRole('button', { name: /Act 1/ }).locator('[data-act-rewards]')).toContainText('2/')

  const acts = page.getByRole('navigation', { name: 'Acts' })
  await acts.getByRole('button', { name: /Act 2/ }).click()
  const altar = page.locator('[data-campaign-step="campaign-a2-charm-altar"]')
  await expect(altar.locator('[data-reward-badge="choice"]')).toBeVisible()
  // The card opens on its picture; the picks and whether they can change are on its back.
  await altar.getByRole('button', { name: /Open card$/ }).click()
  const card = page.getByRole('dialog', { name: 'Relic Altar' })
  await card.getByRole('button', { name: 'How to get it' }).click()
  await expect(card.locator('[data-pick-note]')).toContainText('change this later')
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()

  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(page.locator('[data-step-detour]').first()).toContainText('Optional detour')
  await expect(page.locator('[data-reward-guides] a')).toHaveAttribute('href', /^https:\/\//)
  await expect(page.locator('[data-step-zone]').filter({ hasText: 'Level' }).first()).toBeVisible()
})

test('league-only quest rows show under their own tag and leave the act progress alone', async ({ page }) => {
  await page.goto('campaign/')
  const acts = page.getByRole('navigation', { name: 'Acts' })
  const act1 = acts.getByRole('button', { name: /Act 1/ })
  await act1.click()
  const league = page.locator('[data-league-quests]')
  await expect(league.locator('[data-league-tag]')).toContainText('Conquerors of Wraeclast only')
  const forged = page.locator('[data-campaign-step="campaign-league-a1-forged-in-blood"]')
  await openLeague(page)
  await expect(forged).toBeVisible()
  await forged.locator('summary').click()
  await expect(forged).toContainText('Sanguar Resin')
  await expect(act1).toContainText('0/')
  await forged.getByRole('button', { name: /^Done:/ }).click()
  await expect(forged.getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await openLeague(page)
  await expect(forged.getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(act1).toContainText('0/')
  await openTotals(page.locator('[data-reward-tracker]'))
  await expect(page.locator('[data-reward-tracker]').getByRole('progressbar', { name: 'Weapon set points' })).toHaveAttribute('aria-valuenow', '0')

  await acts.getByRole('button', { name: /Act 6/ }).click()
  await expect(league).toContainText('no league quests in Act 6')
  await expect(page.locator('[data-campaign-step^="campaign-league-"]')).toHaveCount(0)
})

test('legacy Forgemark names find the current Campaign reference', async ({ page }) => {
  await page.goto('')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  // The loading shell (aria-busy) swaps for the real dialog when its chunk arrives. A fill that lands during that
  // swap can be dropped, leaving an empty query, so type only once the real dialog is in.
  await expect(page.getByRole('dialog')).not.toHaveAttribute('aria-busy', 'true')
  const query = page.getByPlaceholder(/Search steps/)
  const result = page.getByRole('dialog').getByText('Upgrading Forgemarks', { exact: true })
  for (const name of ['Crimson Copper', 'Crimson Leather', 'Crimson Silver']) {
    await query.fill(name)
    await expect(result).toBeVisible()
  }
  await result.click()
  await expect(page).toHaveURL(/campaign\/?#upgrading-forgemarks$/)
  await expect(page.locator('#upgrading-forgemarks')).toContainText('Sanguar Oil')
})

test('Campaign marks the Venom and Shark Fin swaps changeable and keeps external walkthroughs independent of ticks', async ({ page }) => {
  await page.goto('campaign/')
  const acts = page.getByRole('navigation', { name: 'Acts' })
  for (const [act, id] of [[3, 'campaign-a3-venom-crypts'], [4, 'campaign-a4-kaimana']] as const) {
    await acts.getByRole('button', { name: new RegExp(`Act ${act}`) }).click()
    // A reward with a bonus to pick opens its card on the back.
    await page.locator(`[data-campaign-step="${id}"]`).getByRole('button', { name: /^Done:.*Pick a bonus$/ }).click()
    await expect(page.getByRole('dialog').locator('[data-pick-note]')).toHaveText('You can change this later on the Passive Skill screen.')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  }
  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(page.getByRole('link', { name: 'Act 5 reward walkthrough' })).toBeVisible()
  await expect(page.locator('.reward-row')).toHaveCount(4)
})

test('a link to a step in another act opens that act, on load and on a later hash change', async ({ page }) => {
  const act4 = campaignActs.find((a) => a.act === 4)!.steps[0]
  const act2 = campaignActs.find((a) => a.act === 2)!.steps[0]
  // The saved act is another one: the link wins.
  await page.addInitScript(() => localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, prefs: { currentAct: 1 } })))
  await page.goto(`campaign/#${act4.id}`)
  const row = (id: string) => page.locator(`[data-campaign-step="${id}"]`)
  await expect(row(act4.id)).toBeInViewport()
  await page.evaluate((id) => { window.location.hash = id }, act2.id)
  await expect(row(act2.id)).toBeInViewport()
  await expect(row(act4.id)).toHaveCount(0)
  // Picking an act by hand still works with the hash in the address.
  await page.getByRole('navigation', { name: 'Acts' }).getByRole('button', { name: /Act 3/ }).click()
  await expect(row(act2.id)).toHaveCount(0)
})

test('the Act 5 route opens from one line, and its ticks are saved but not counted', async ({ page }) => {
  await page.goto('campaign/')
  const act5 = page.getByRole('navigation', { name: 'Acts' }).getByRole('button', { name: /Act 5/ })
  await act5.click()
  const route = page.locator('[data-act-route]')
  const steps = campaignActs.find((a) => a.act === 5)!.steps
  await route.locator('summary').first().click()
  await expect(route.locator('[data-campaign-step]')).toHaveCount(steps.filter((s) => !isRewardStep(s)).length)
  await expect(route.locator('[data-route-reward]')).toHaveCount(4)
  const slums = page.locator('[data-campaign-step="campaign-a5-slums"]').getByRole('button', { name: /^Done:/ })
  await slums.click()
  await expect(slums).toHaveAttribute('aria-pressed', 'true')
  await expect(act5).toContainText('0/4')

  // A link to a route zone opens its act and the closed route.
  await page.goto('')
  await page.goto('campaign/#campaign-a5-slums')
  await expect(slums).toBeInViewport()
  await expect(slums).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-route-reward="campaign-a5-cisterns"] a').click()
  await expect(page.locator('#campaign-a5-cisterns')).toBeInViewport()
  // Only the latest target is outlined.
  await expect(page.locator('.search-highlight')).toHaveCount(1)
  await expect(page.locator('#campaign-a5-cisterns')).toHaveClass(/search-highlight/)
})

test('an optional detour shows once, and the zone line stays on one line on a phone', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('campaign/')
  await page.getByRole('navigation', { name: 'Acts' }).getByRole('button', { name: /Act 5/ }).click()
  const thrax = page.locator('#campaign-a5-grand-arena')
  await expect(thrax.locator('[data-step-detour]:visible')).toHaveCount(1)
  await expect(thrax.locator('[data-step-detour]:visible')).toContainText('Optional detour')
  const lines = await thrax
    .locator('[data-step-meta]')
    .evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
  expect(lines).toBe(1)
})

test('a tick lights its card, and the share card counts it', async ({ page }) => {
  await page.goto('campaign/')
  const share = page.locator('[data-share-card]')
  await expect(share.locator('[data-share-count]')).toContainText('0 of 26 cards')
  // One line until there is a card to show.
  await expect(share.locator('[data-share-total]')).toHaveCount(0)
  await expect(share.getByRole('link', { name: /^Open the binder: *Reliquary$/ })).toHaveAttribute('href', /\/reliquary\/?$/)
  await expect(share.getByRole('button', { name: 'Copy build summary' })).toHaveCount(0)

  const beira = page.locator('[data-campaign-step="campaign-a1-beira"]')
  await beira.getByRole('button', { name: /^Done:/ }).click()
  await expect(beira).toHaveAttribute('data-lit', '')
  await expect(share.locator('[data-share-count]')).toContainText('1 of 26 cards')
  await expect(share.locator('[data-share-total]')).toHaveCount(4)
  await expect(share.locator('[data-share-total="resistance"]')).toContainText('10%')
  await expect(share.getByRole('button', { name: /^Beira: .*Open card$/ })).toBeVisible()
})

test('a row opens its card on the picture, it turns over, and closing goes back to the row', async ({ page }) => {
  await page.goto('campaign/')
  const open = page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /Open card$/ })
  await open.click()
  const card = page.getByRole('dialog', { name: 'Beira' })
  await expect(card.locator('.big-face').last()).toHaveAttribute('inert', '')
  await card.getByRole('button', { name: 'How to get it' }).click()
  await expect(card.locator('.big-face').first()).toHaveAttribute('inert', '')
  await expect(card.getByText('Beira is north of the start of Clearfell.')).toBeVisible()
  await card.getByRole('button', { name: 'Next card' }).click()
  await expect(page.getByRole('dialog', { name: 'The Crowbell' })).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('a bonus is picked on the back of its card before the claim, and the pick survives a reload', async ({ page }) => {
  await page.goto('campaign/#campaign-a3-venom-crypts')
  const done = page.locator('[data-campaign-step="campaign-a3-venom-crypts"]').getByRole('button', { name: /^Done:/ })
  await done.click()
  const card = page.getByRole('dialog', { name: "Servi's Venom" })
  const option = card.getByRole('button', { name: /Stun Threshold/ })
  await option.click()
  await expect(option).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  // Picking never ticks the row by itself.
  await expect(done).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await done.click()
  await expect(done).toHaveAttribute('aria-pressed', 'true')
})

const seed = (page: Page, ids: string[]) =>
  page.addInitScript((doneStepIds) => {
    if (localStorage.getItem('poe2-endgame-companion:v1')) return
    localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, prefs: { currentAct: 1 }, campaign: { doneStepIds } }))
  }, ids)
const act1 = campaignActs[0].steps.map((s) => s.id)

for (const [size, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]] as const) {
  test(`the next reward and its button are on the first ${size} screen, with one reward missed`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await seed(page, [...act1.filter((id) => id !== 'campaign-a1-crowbell'), 'campaign-a2-kabala'])
    await page.goto('campaign/')
    // The act of the next reward opens, not the one saved before.
    const next = page.locator('.reward-row[data-state="next"]')
    await expect(next).toHaveAttribute('data-campaign-step', 'campaign-a2-charm-altar')
    const gold = page.locator('main .btn-primary')
    await expect(gold).toHaveCount(1)
    const box = (await gold.boundingBox())!
    // Clear of the phone's tab bar.
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height - (size === 'phone' ? 56 : 0))
    await expect(page.locator('[data-missed-step="campaign-a1-crowbell"]')).toContainText('Missed in Act 1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
  })
}

test('claiming folds the row, keeps the keyboard there, and can be taken back', async ({ page }) => {
  await seed(page, act1.slice(1))
  await page.goto('campaign/')
  const count = page.locator('[data-campaign-count]')
  await expect(count).toHaveText(/^\s*5 of 28/)
  const beira = page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /^Done:/ })
  await beira.press('Enter')
  await expect(count).toHaveText(/^\s*6 of 28/)
  await expect(beira).toHaveAttribute('aria-pressed', 'true')
  await expect(beira).toBeFocused()
  await beira.press('Enter')
  await expect(count).toHaveText(/^\s*5 of 28/)
  await expect(beira).toHaveAttribute('aria-pressed', 'false')
  await beira.press('Enter')
  // Act 1 is finished: the end of its route leads on with the gold button.
  await page.locator('[data-route-on]').getByRole('button', { name: /On to Act 2/ }).click()
  await expect(page.locator('.reward-row[data-state="next"]')).toBeInViewport()
  await expect(page.getByRole('navigation', { name: 'Acts' }).getByRole('button', { name: /Act 2/ })).toBeFocused()
})
