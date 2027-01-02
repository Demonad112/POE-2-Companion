import { engineMatchesData } from './engine-release'
import { mainCode } from './main-payload'
import { expect, openTab, test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

/**
 * C1 (phone-layout): the advice and the first action of each page sit near the top of a 390 x 844 phone. The limits are
 * measured from the top of the page.
 */
test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout')
  await page.setViewportSize({ width: 390, height: 844 })
})

const pageTop = (at: Locator) => at.evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY))

async function openExample(page: Page) {
  await page.goto('character/')
  await page.getByRole('button', { name: 'Try an example character' }).click()
  await expect(page.locator('[data-next-steps]:not([data-pending])')).toBeVisible({ timeout: 30_000 })
}

test('Character: Next step comes right after the grades', async ({ page }) => {
  await openExample(page)
  await expect.poll(() => pageTop(page.locator('#next-steps-title'))).toBeLessThanOrEqual(1600)
  // In the page order too, not only on screen: a screen reader meets the advice before the charts.
  const order = await page.evaluate(() => {
    const all = [...document.querySelectorAll('.ov2-grades, [data-next-steps], .ov2-col')]
    return all.map((e) => (e.matches('.ov2-grades') ? 'grades' : e.matches('[data-next-steps]') ? 'next' : 'column'))
  })
  expect(order).toEqual(['grades', 'next', 'column', 'column'])
})

test('Checklist: the first step can be ticked near the top, and the page keeps its order', async ({ page }) => {
  await page.goto('checklist/')
  const tick = page.locator('details[id^="phase-"] button[aria-label^="Done:"]').first()
  await expect(tick).toBeVisible()
  expect(await pageTop(tick)).toBeLessThanOrEqual(1150)
  const tops: number[] = []
  for (const at of ['[aria-labelledby="next-step-title"]', 'nav[aria-label="Checklist phases"]', '[aria-label="Planning tools"]', '[data-reference]']) {
    tops.push(await pageTop(page.locator(at)))
  }
  tops.push(await pageTop(page.getByRole('button', { name: 'Export file' })))
  expect(tops).toEqual([...tops].sort((a, b) => a - b))
})

test('Start: the four steps are one tap away at the top', async ({ page }) => {
  await page.goto('start/')
  const jumps = page.getByRole('navigation', { name: 'Steps on this page' }).getByRole('link')
  await expect(jumps).toHaveCount(4)
  expect(await pageTop(jumps.first())).toBeLessThanOrEqual(800)
  for (const box of await Promise.all((await jumps.all()).map((l) => l.boundingBox()))) expect(box!.height).toBeGreaterThanOrEqual(44)
  await jumps.nth(2).click()
  await expect(page.locator('#s3')).toBeInViewport()
})

test('Campaign: the first tick is near the top, and the reward totals open from one line', async ({ page }) => {
  await page.goto('campaign/')
  expect(await pageTop(page.locator('[data-campaign-step] button[aria-label^="Done:"]').first())).toBeLessThanOrEqual(900)
  const tracker = page.locator('[data-reward-tracker]')
  await expect(tracker).toContainText('Permanent rewards')
  await expect(tracker.getByRole('progressbar')).toHaveCount(0)
  await tracker.getByRole('button', { name: /Permanent rewards/ }).click()
  await expect(tracker.getByRole('progressbar', { name: 'Spirit' })).toBeVisible()
  await expect(tracker.locator('[data-reward-basis]')).toBeVisible()
})

test('Builds: the filters sit behind one button, and the first guide starts on the first screen', async ({ page }) => {
  await page.goto('builds/')
  const card = page.getByTestId('build-card').first()
  await expect(card).toBeVisible()
  expect(await pageTop(card)).toBeLessThan(844)
  const button = page.getByRole('button', { name: /^Filters/ })
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByLabel('Stage')).toBeHidden()
  expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator(`[id="${await button.getAttribute('aria-controls')}"]`)).toBeVisible()
  await page.getByLabel('Stage').selectOption('endgame')
  await button.click()
  await expect(button).toHaveText('Filters (1 active)')
  await expect(page.getByLabel('Stage')).toBeHidden()
})

test('Character: all seven tabs are on screen, on two rows', async ({ page }) => {
  await openExample(page)
  const tabs = page.getByRole('tablist', { name: 'Character sections' }).getByRole('tab')
  await expect(tabs).toHaveCount(7)
  const boxes = await Promise.all((await tabs.all()).map((t) => t.boundingBox()))
  for (const box of boxes) {
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(390)
    expect(box!.height).toBeGreaterThanOrEqual(44)
  }
  expect(new Set(boxes.map((b) => Math.round(b!.y))).size).toBe(2)
})

test('Trade: "Open on trade site" is on the first screen', async ({ page }) => {
  await page.goto('trade/')
  const link = page.getByRole('link', { name: 'Open on trade site' })
  await expect(link).toBeVisible()
  const bar = (await page.locator('.tab-bar').boundingBox())!
  const box = (await link.boundingBox())!
  expect(await pageTop(link)).toBeLessThan(844)
  expect(box.y + box.height).toBeLessThanOrEqual(bar.y)
  expect(box.height).toBeGreaterThanOrEqual(44)
})

test('Atlas: all five tabs are on screen, with no sideways scroll', async ({ page }) => {
  await page.goto('atlas/')
  const list = page.getByRole('tablist', { name: 'Atlas guide sections' })
  const tabs = list.getByRole('tab')
  await expect(tabs).toHaveCount(5)
  for (const tab of await tabs.all()) {
    const box = (await tab.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect((await tapArea(tab)).height).toBeGreaterThanOrEqual(44)
  }
  expect(await list.evaluate((e) => e.parentElement!.scrollWidth - e.parentElement!.clientWidth)).toBeLessThanOrEqual(1)
})

/** How wide and tall the area is where a tap lands on this control, along the lines through its centre. */
const tapArea = (at: Locator) =>
  at.evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
    const r = el.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const mine = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y)
      return !!hit && (el.contains(hit) || !!hit.closest('label')?.contains(el))
    }
    let width = 0
    let height = 0
    for (let d = -40; d <= 40; d++) {
      if (mine(cx + d, cy)) width++
      if (mine(cx, cy + d)) height++
    }
    return { width, height }
  })

test('Atlas rows and the patch notice take a tap over at least 44 x 44 px', async ({ page }) => {
  await page.goto('atlas/')
  const small: string[] = []
  const rows = [page.getByRole('button', { name: 'About patch data' }), page.getByRole('button', { name: 'Dismiss patch notice' })]
  rows.push(...(await page.locator('main input[aria-label^="Allocated"]:visible').all()))
  rows.push(...(await page.locator('main button[aria-label^="More about"]:visible').all()))
  expect(rows.length).toBeGreaterThan(10)
  for (const row of rows) {
    const { width, height } = await tapArea(row)
    if (width < 44 || height < 44) small.push(`${await row.getAttribute('aria-label')}: ${width}x${height}`)
  }
  expect(small).toEqual([])
})

test('the patch notice leaves the menu button its full 44 px (#236)', async ({ page }) => {
  await page.goto('')
  await expect(page.locator('.patch-banner')).toBeVisible()
  expect((await tapArea(page.getByRole('button', { name: 'Menu', exact: true }))).height).toBeGreaterThanOrEqual(44)
})

test('Atlas memory fork ticks take a tap over at least 44 x 44 px', async ({ page }) => {
  await page.goto('atlas/')
  await page.getByRole('tab', { name: /^Memory forks/ }).click()
  const ticks = page.locator('main input[aria-label^="Allocated"]:visible')
  await expect(ticks.first()).toBeVisible()
  for (const tick of await ticks.all()) {
    const { width, height } = await tapArea(tick)
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44)
  }
})

test('a link to a row lands under the header, not halfway down the screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [path, id, bar] of [
    ['campaign/', 'campaign-a1-king-in-the-mists', '.site-header'],
    ['checklist/', 'step-atlas-rules', 'nav[aria-label="Checklist phases"]'],
    ['atlas/', 'cluster-valuable-paths', '.atlas-bar'],
  ] as const) {
    await page.goto('about:blank')
    await page.goto(`${path}#${id}`)
    const target = page.locator(`[id="${id}"]`)
    const top = () => target.evaluate((e) => Math.round(e.getBoundingClientRect().top))
    await expect.poll(top, { message: path }).toBeLessThanOrEqual(150)
    // Clear of the sticky bar above it.
    const under = await page.locator(bar).first().evaluate((e) => Math.round(e.getBoundingClientRect().bottom))
    expect(await top(), path).toBeGreaterThanOrEqual(under)
  }
})

/**
 * Between a data bump and the engine re-pin (docs/runbooks/pob-upgrade.md) the calculator is off: the page says so and
 * offers no button. The three tests below check that state instead of the tap until the two match again.
 */
async function expectCalculatorOff(page: Page, scope: Page | Locator = page) {
  await expect(scope.locator('#panel-damage')).toBeVisible()
  await expect(scope.getByTestId('engine-line')).toContainText(/^Calculator off · /)
  await expect(page.getByRole('button', { name: /^Calculate every skill/ })).toHaveCount(0)
}

test('the calculator asks for nothing before the tap, and starts after it', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/pob-calc/')) asked.push(r.url())
  })
  await openExample(page)
  // Every pass has run and the other tabs' code is warm by now; still nothing.
  await openTab(page, 'damage')
  if (!engineMatchesData) {
    await expectCalculatorOff(page)
    expect(asked).toEqual([])
    return
  }
  const start = page.getByRole('button', { name: /^Calculate every skill/ })
  await expect(start).toBeVisible()
  await expect(start).toContainText('4 MB')
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect(asked).toEqual([])
  await start.click()
  await expect.poll(() => asked.length).toBeGreaterThan(0)
  await expect(start).toHaveCount(0)
})

test('an empty reference slot leaves the button on your own character', async ({ page }) => {
  await openExample(page)
  await openTab(page, 'damage')
  const start = page.getByRole('button', { name: /^Calculate every skill/ })
  if (engineMatchesData) await expect(start).toBeVisible()
  else await expectCalculatorOff(page)
  const slots = page.getByRole('group', { name: 'Character slot' })
  await slots.getByRole('button', { name: 'Builds' }).click()
  await expect(page.getByTestId('reference-slot')).toBeVisible()
  await slots.getByRole('button', { name: 'My Character' }).click()
  await openTab(page, 'damage')
  if (engineMatchesData) await expect(start).toBeVisible()
  else await expectCalculatorOff(page)
})

test('one tap covers the reference build too', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/pob-calc/')) asked.push(r.url())
  })
  await openExample(page)
  await openTab(page, 'damage')
  if (engineMatchesData) {
    await page.getByRole('button', { name: /^Calculate every skill/ }).click()
    await expect.poll(() => asked.length).toBeGreaterThan(0)
  } else await expectCalculatorOff(page)
  await page.getByRole('group', { name: 'Character slot' }).getByRole('button', { name: 'Builds' }).click()
  const slot = page.getByTestId('reference-slot')
  await slot.getByLabel('Or paste your own build code').fill(mainCode)
  await slot.getByRole('button', { name: 'Analyse this code' }).click()
  await expect(slot.locator('#verdict-title')).toHaveText(/^[A-Z].+\.$/, { timeout: 30_000 })
  if (!engineMatchesData) {
    await slot.getByRole('tab', { name: 'Damage' }).click()
    await expectCalculatorOff(page, slot)
    expect(asked).toEqual([])
    return
  }
  // The engine's line is in the notice, which opens itself when the engine fails: tap only while it is closed.
  await expect(async () => {
    const line = slot.getByTestId('engine-status')
    if (!(await line.isVisible())) await slot.getByTestId('character-status').locator('summary').click({ timeout: 2000 })
    await expect(line).toBeVisible({ timeout: 2000 })
  }).toPass()
  await slot.getByRole('tab', { name: 'Damage' }).click()
  await expect(page.getByRole('button', { name: /^Calculate every skill/ })).toHaveCount(0)
})

test('the yellow note names stats, not ids', async ({ page }) => {
  await openExample(page)
  const note = page.getByTestId('line-check-note')
  await expect(note).toContainText('Lightning Resistance')
  await expect(note).not.toContainText('breakdown:')
})

test('ticks and the import history survive a reload', async ({ page }) => {
  await page.goto('checklist/')
  const step = page.locator('details[id^="phase-"] button[aria-label^="Done:"]').first()
  await step.click()
  await expect(step).toHaveAttribute('aria-pressed', 'true')
  await page.goto('campaign/')
  const reward = page.locator('[data-campaign-step] button[aria-label^="Done:"]').first()
  await reward.click()
  await expect(reward).toHaveAttribute('aria-pressed', 'true')
  await page.goto('character/')
  await page.getByLabel('PoB code, build link or character JSON').fill(mainCode)
  await page.getByLabel('Character name (optional)').fill('Reload check')
  await page.getByRole('button', { name: 'Analyse code' }).click()
  const saved = () => page.evaluate(() => localStorage.getItem('poe2-endgame-companion:recent-characters:v1') ?? '')
  await expect.poll(saved, { timeout: 30_000 }).toContain('Reload check')
  const before = await saved()
  await page.reload()
  expect(await saved()).toBe(before)
  await page.goto('checklist/')
  await expect(step).toHaveAttribute('aria-pressed', 'true')
  await page.goto('campaign/')
  await expect(page.locator('[data-campaign-step] button[aria-label^="Done:"]').first()).toHaveAttribute('aria-pressed', 'true')
})
