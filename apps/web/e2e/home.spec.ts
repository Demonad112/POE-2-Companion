import { expect, test } from './fixtures'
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
  const tools = ['checklist', 'character', 'atlas', ...(FARM_PUBLIC ? ['dashboard'] : [])]
  await expect(cards).toHaveCount(tools.length)
  const hrefs = await cards.evaluateAll((els) => els.map((el) => el.getAttribute('href')!.replace(/\/$/, '')))
  expect(hrefs.map((h) => h.split('/').pop())).toEqual(tools)
  await expect(cards.first()).toContainText('Launch module')
  for (const card of await cards.all()) {
    const box = (await card.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
  // Wide screens draw one thread node per card; phones (one column) drop the rail.
  const nodes = page.locator('.thread-node')
  if (isMobile) await expect(page.locator('.thread-rail')).toBeHidden()
  else await expect(nodes).toHaveCount(tools.length)
})

test('the readiness list is quiet: state words without chip frames (polish)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones show the count line, not the list')
  await page.goto('')
  // The shipped data is 1.0.0 and LIVE_PATCH defaults to it, so the list reads "What works right now".
  const list = page.getByRole('region', { name: 'What works right now' })
  await expect(list.locator('.ds-state').first()).toBeVisible()
  await expect(list.locator('.chip')).toHaveCount(0)
  expect(await list.locator('.ds-state').first().evaluate((el) => getComputedStyle(el).textTransform)).toBe('none')
})

test('the Tonight card times a session and ticks the real checklist step', async ({ page }) => {
  await page.clock.install()
  await page.goto('')
  const card = page.getByTestId('home-tonight')
  const first = (await card.getByRole('link').textContent())!
  await card.getByRole('button', { name: '20 min' }).click()
  await expect(card.getByRole('timer')).toHaveText('20:00')
  await card.getByRole('button', { name: 'Start session' }).click()
  await page.clock.fastForward('06:00')
  await expect(card.getByRole('timer')).toHaveText(/^1[34]:\d\d$/)
  await card.getByRole('button', { name: 'Done, next step' }).click()
  await expect(card.getByRole('link')).not.toHaveText(first)
  await expect(card).toContainText('≈ est. 2 steps fit in the time left')
  await expect(page.getByTestId('home-next')).toContainText(/ · 1\/\d+$/)

  await page.reload()
  await expect(card.getByRole('button', { name: 'End session' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})

test('picking a length does not bring an expired Tonight session back', async ({ page }) => {
  await page.clock.install()
  await page.goto('')
  const card = page.getByTestId('home-tonight')
  await card.getByRole('button', { name: '20 min' }).click()
  await card.getByRole('button', { name: 'Start session' }).click()
  await page.clock.fastForward('01:40:00')
  await card.getByRole('button', { name: '90 min' }).click()
  await expect(card.getByRole('timer')).toHaveText('90:00')
  await expect(card.getByRole('button', { name: 'Start session' })).toBeVisible()
})
