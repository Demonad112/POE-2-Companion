import { expect, test } from './fixtures'

/** E1, E2: the centred hero holds both buttons over a still ring; Up next leads under it across the full width. */
test('home: the hero holds both buttons, then Up next spans the full width under it (E1, E2)', async ({ page }) => {
  await page.goto('')
  const hero = page.locator('[data-draw-in]')
  await expect(hero.getByRole('link', { name: 'Analyse my character' })).toBeVisible()
  await expect(hero.getByRole('link', { name: 'Open the checklist' })).toBeVisible()
  await expect(hero.locator('.hero-ring')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Where are you right now?' })).toHaveCount(0)

  const next = page.getByTestId('home-next')
  await expect(next.locator('#next-step-title')).toHaveText(/^Next: /)
  const heroBox = (await page.locator('.hero-wrap').boundingBox())!
  const nextBox = (await next.boundingBox())!
  expect(nextBox.y).toBeGreaterThanOrEqual(heroBox.y + heroBox.height - 1)
  expect(Math.abs(nextBox.width - heroBox.width)).toBeLessThanOrEqual(1)

  // One bar segment per step: the step up next is outlined, and Mark done fills it.
  const total = Number((await next.textContent())!.match(/Step \d+ of (\d+)/)![1])
  const segments = next.getByTestId('step-bar').locator('span')
  await expect(segments).toHaveCount(total)
  await expect(segments.first()).toHaveAttribute('data-state', 'next')
  await next.getByRole('button', { name: /Mark done/ }).click()
  await expect(segments.first()).toHaveAttribute('data-state', 'done')
  await expect(segments.nth(1)).toHaveAttribute('data-state', 'next')

  // The ring is clipped sideways: no horizontal scroll at any width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})

test('phone first screen: the title, the pitch and both buttons sit above the fold (E1)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone viewport only')
  await page.goto('')
  const fold = page.viewportSize()!.height
  for (const loc of [
    page.locator('h1.hero-title'),
    page.locator('.hero-pitch'),
    page.getByRole('link', { name: 'Analyse my character' }),
    page.getByRole('link', { name: 'Open the checklist' }),
  ]) {
    await expect(loc).toBeVisible()
    const box = (await loc.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(fold)
  }
})

test('home says the step count once, and the Up next card is opaque over the ring (polish)', async ({ page }) => {
  await page.goto('')
  const next = page.getByTestId('home-next')
  await expect(next).toContainText(/Step \d+ of \d+/)
  // Progress carries the Atlas allocation alone: no second checklist count under Up next.
  const progress = page.getByTestId('home-progress')
  await expect(progress.getByRole('progressbar')).toHaveCount(1)
  await expect(progress.getByRole('progressbar', { name: 'Atlas allocation' })).toBeVisible()
  // The lead card is a data panel, so neither the ring nor the star lines cross its text.
  const card = next.locator('.card').first()
  await expect(card).toHaveAttribute('data-surface', 'data')
  expect(await card.evaluate((el) => getComputedStyle(el).backgroundImage)).not.toBe('none')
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
