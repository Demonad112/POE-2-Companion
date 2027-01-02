import { expect, test } from './fixtures'
import { campaignActs, isRewardStep } from '../src/data/campaign'
import { RELIQUARY_CARDS } from '../src/data/reliquary'
import { reliquaryTotals, totalsRow } from '../src/lib/reliquaryTotals'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

/** The next step, its reason and one gold button open the page (HOME-1); the second button and the Checklist link follow (HOME-5). */
test('home: a new player starts on the first Campaign card, and a tick moves the panel on', async ({ page }) => {
  await page.goto('')
  const next = page.getByTestId('home-next')
  await expect(next.getByRole('heading', { level: 2 })).toHaveText('Kill Beira of the Rotten Pack')
  await expect(next).toContainText('Act 1, Clearfell')
  await expect(next).toContainText('+10% Cold Resistance, permanent.')
  await expect(next.getByRole('link', { name: 'Show me how' })).toHaveAttribute('href', /\/campaign\/?#campaign-a1-beira$/)
  await expect(next.getByRole('link', { name: 'Analyse my character' })).toBeVisible()
  await expect(next.locator('.rel-card[data-mark="next"]')).toBeVisible()
  await expect(page.locator('main .btn-primary')).toHaveCount(1)

  await next.getByRole('link', { name: 'Past the campaign? Start the checklist' }).click()
  await expect(page).toHaveURL(/\/checklist\/?$/)
  const title = page.locator('#next-step-title')
  const first = await title.textContent()
  await page.getByRole('button', { name: /Mark done/ }).click()
  await expect(title).not.toHaveText(first!)
  await page.goto('')
  await expect(next.getByRole('heading', { level: 2 })).toHaveText('Know the three rules of the Atlas rush')
  await expect(next).toContainText(/Checklist 1 \/ \d+/)
  await expect(next.getByRole('link', { name: 'Open this step' })).toHaveAttribute('href', /\/checklist\/?#step-/)

  // The star map is clipped sideways: no horizontal scroll at any width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})

test('first screen: the title, the next step and its button sit above the fold, clear of the tab bar (HOME-1)', async ({ page }) => {
  await page.goto('')
  const tabBar = await page.locator('.tab-bar').boundingBox()
  const fold = tabBar?.y ?? page.viewportSize()!.height
  const next = page.getByTestId('home-next')
  for (const loc of [page.locator('h1.hero-title'), next.getByRole('heading', { level: 2 }), next.getByRole('link', { name: 'Show me how' })]) {
    await expect(loc).toBeVisible()
    const box = (await loc.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(fold)
  }
})

test('every link in the next step and the Reliquary row takes a 44 px tap (HOME-3)', async ({ page }) => {
  await page.addInitScript((ids) => {
    localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, campaign: { doneStepIds: ids } }))
  }, [campaignActs[1].steps[0].id])
  await page.goto('')
  await expect(page.getByTestId('home-next')).toContainText('Missed in Act 1')
  for (const link of await page.locator('.next-step a, .reliquary-row a').all()) {
    const box = (await link.boundingBox())!
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  }
})

test('the modules launch their tools, in the mockup order, each with its own figure', async ({ page }) => {
  await page.goto('')
  const cards = page.locator('a.module-card')
  const tools = ['campaign', 'checklist', 'character', 'atlas', ...(FARM_PUBLIC ? ['dashboard'] : [])]
  await expect(cards).toHaveCount(tools.length)
  const hrefs = await cards.evaluateAll((els) => els.map((el) => el.getAttribute('href')!.replace(/\/$/, '')))
  expect(hrefs.map((h) => h.split('/').pop())).toEqual(tools)
  await expect(cards.nth(0)).toContainText('Open campaign')
  await expect(cards.nth(0)).toContainText(/0 \/ \d+ steps/)
  await expect(cards.nth(1)).toContainText('Open checklist')
  for (const card of await cards.all()) {
    const box = (await card.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
  const figures = await cards.locator('.module-deco').evaluateAll((els) => els.map((el) => el.innerHTML))
  expect(new Set(figures).size).toBe(tools.length)
})

test('Home stays in the act the player is in, shows the skipped bench as missed, and opens the step in Campaign (HOME-2)', async ({ page }) => {
  const bench = 'campaign-a1-salvaging-bench'
  const done = [...campaignActs[0].steps.map((s) => s.id).filter((id) => id !== bench), campaignActs[1].steps[0].id]
  await page.addInitScript((ids) => {
    localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, campaign: { doneStepIds: ids } }))
  }, done)
  await page.goto('')
  const next = page.getByTestId('home-next')
  const step = campaignActs[1].steps[1]
  await expect(next.getByRole('heading', { level: 2 })).toHaveText('Place both clan relics on the altar')
  await expect(next).toContainText(`Campaign ${done.length} / ${campaignActs.flatMap((a) => a.steps).filter(isRewardStep).length}`)
  await expect(next.getByRole('link', { name: /Missed in Act 1/ })).toHaveAttribute('href', new RegExp(`/campaign/?#${bench}$`))
  await next.getByRole('link', { name: 'Show me how' }).click()
  await expect(page).toHaveURL(new RegExp(`/campaign/?#${step.id}$`))
  await expect(page.locator(`#${step.id}`)).toBeInViewport()
})

test('the Reliquary row sits under the next step: an invitation first, then the newest cards and the totals above zero (HOME-4)', async ({ page }) => {
  await page.goto('')
  const peek = page.getByTestId('reliquary-peek')
  const total = RELIQUARY_CARDS.length
  await expect(peek).toContainText(`0 / ${total}`)
  await expect(peek).toContainText('Claim your first reward')
  await expect(peek.locator('dd')).toHaveCount(0)
  await expect(peek.getByRole('link', { name: 'Open Reliquary' })).toHaveAttribute('href', /\/reliquary\/?$/)
  const nextBox = (await page.getByTestId('home-next').boundingBox())!
  expect((await peek.boundingBox())!.y).toBeGreaterThanOrEqual(nextBox.y + nextBox.height)

  // Seven Campaign ticks claim seven cards. The row fits the height it kept for them, so the page doesn't jump as they load.
  const seven = RELIQUARY_CARDS.slice(0, 7).map((c) => c.id)
  await page.evaluate((ids) => {
    localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, campaign: { doneStepIds: ids } }))
  }, seven)
  await page.reload()
  await expect(peek).toContainText(`7 / ${total} claimed`)
  await expect(peek.locator('dd')).toHaveText(totalsRow(reliquaryTotals(new Set(seven), {})).map((t) => t.value).filter((v) => v !== '0'))
  await expect(peek.getByRole('img')).toHaveCount(3)
  const kept = await peek.evaluate((el) => parseFloat(getComputedStyle(el).minHeight))
  expect((await peek.boundingBox())!.height).toBeCloseTo(kept, 0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})
