import { expect, test } from './fixtures'
import { campaignActs, isRewardStep } from '../src/data/campaign'
import { RELIQUARY_CARDS } from '../src/data/reliquary'
import { reliquaryTotals, totalsRow } from '../src/lib/reliquaryTotals'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

/** E1, E2 (v2): the hero holds both actions over the star map; the progress line under it names the next step. */
test('home: the hero holds both actions, then the progress line names the next step (E1, E2)', async ({ page }) => {
  await page.goto('')
  const hero = page.locator('[data-draw-in]')
  await expect(hero.getByRole('link', { name: 'Analyse my character' })).toBeVisible()
  await expect(hero.getByRole('link', { name: 'Start the checklist' })).toBeVisible()
  await expect(hero.locator('.home-hero-sky')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Where are you right now?' })).toHaveCount(0)

  const next = page.getByTestId('home-next')
  await expect(next).toContainText(/^Next: .+ · 0\/\d+$/)
  const step = next.getByRole('link')
  await expect(step).toHaveAttribute('href', /\/checklist\/?#step-/)
  const heroBox = (await hero.boundingBox())!
  const nextBox = (await next.boundingBox())!
  expect(nextBox.y).toBeGreaterThanOrEqual(heroBox.y + heroBox.height - 1)

  // Ticking the step on the checklist moves the line on to the next one.
  const first = (await step.textContent())!
  await page.goto('checklist/')
  await page.getByRole('button', { name: /Mark done/ }).click()
  await page.goto('')
  await expect(next).toContainText(/ · 1\/\d+$/)
  await expect(next.getByRole('link')).not.toHaveText(first)

  // The star map is clipped sideways: no horizontal scroll at any width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})

test('phone first screen: the title, the lede and both actions sit above the fold (E1)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone viewport only')
  await page.goto('')
  const fold = page.viewportSize()!.height
  for (const loc of [
    page.locator('h1.hero-title'),
    page.locator('.hero-lede'),
    page.getByRole('link', { name: 'Analyse my character' }),
    page.getByRole('link', { name: 'Start the checklist' }),
  ]) {
    await expect(loc).toBeVisible()
    const box = (await loc.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(fold)
  }
})

test('the modules launch their tools, in the mockup order, on the gold thread', async ({ page, isMobile }) => {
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
  // Wide screens draw one thread node per card; phones (one column) drop the rail.
  const nodes = page.locator('.thread-node')
  if (isMobile) await expect(page.locator('.thread-rail')).toBeHidden()
  else await expect(nodes).toHaveCount(tools.length)
})

test('a Campaign tick makes the Next line follow Campaign, and its link opens the step in its act', async ({ page }) => {
  await page.addInitScript((ids) => {
    localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, campaign: { doneStepIds: ids } }))
  }, campaignActs[0].steps.map((s) => s.id))
  await page.goto('')
  const next = page.getByTestId('home-next')
  const step = campaignActs[1].steps[0]
  await expect(next.getByRole('link')).toHaveText(step.title)
  await expect(next).toContainText(`${campaignActs[0].steps.length}/${campaignActs.flatMap((a) => a.steps).filter(isRewardStep).length}`)
  await next.getByRole('link').click()
  await expect(page).toHaveURL(new RegExp(`/campaign/?#${step.id}$`))
  await expect(page.locator(`#${step.id}`)).toBeInViewport()
})

test('the Reliquary peek sits under the Next line: an empty hand first, then the lit cards and their totals', async ({ page }) => {
  await page.goto('')
  const peek = page.getByTestId('reliquary-peek')
  const total = RELIQUARY_CARDS.length
  await expect(peek).toContainText(`0 / ${total}`)
  await expect(peek).toContainText('Tick your first reward')
  await expect(peek.locator('dd')).toHaveCount(4)
  await expect(peek.getByRole('link', { name: 'Open deck' })).toHaveAttribute('href', /\/reliquary\/?$/)
  const nextBox = (await page.getByTestId('home-next').boundingBox())!
  const empty = (await peek.boundingBox())!
  expect(empty.y).toBeGreaterThanOrEqual(nextBox.y + nextBox.height)

  // Seven Campaign ticks light seven cards. The panel keeps its height, so the page doesn't jump as the ticks load.
  const seven = RELIQUARY_CARDS.slice(0, 7).map((c) => c.id)
  await page.evaluate((ids) => {
    localStorage.setItem('poe2-endgame-companion:v1', JSON.stringify({ version: 1, campaign: { doneStepIds: ids } }))
  }, seven)
  await page.reload()
  await expect(peek).toContainText(`7 / ${total} reward cards lit`)
  await expect(peek.locator('dd')).toHaveText(totalsRow(reliquaryTotals(new Set(seven), {})).map((t) => t.value))
  await expect(peek.locator('.rel-more')).toContainText('+2')
  expect((await peek.boundingBox())!.height).toBeCloseTo(empty.height, 0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})
