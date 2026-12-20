import { expect, test } from './fixtures'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

const tabBar = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Tools' })

test('the tool tab bar shows on phones and the header keeps brand, Patch and Menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('checklist/')
  const bar = tabBar(page)
  await expect(bar).toBeVisible()
  await expect(bar.getByRole('link')).toHaveText(['Home', 'Progress', 'Character', 'Builds'])
  await expect(bar.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  await expect(bar.getByRole('button', { name: 'More' })).not.toHaveAttribute('aria-current', /.+/)
  const header = page.getByRole('navigation', { name: 'Primary' })
  await expect(header.getByRole('link', { name: 'Campaign' })).toBeHidden()
  await expect(header.getByRole('link', { name: 'PoE2 Endgame Companion' })).toBeVisible()
  // Search moves to the More sheet at 980px and below (v2's one breakpoint).
  await expect(header.getByRole('button', { name: 'Search' })).toBeHidden()
  await expect(header.locator('.badge')).toContainText(/\d+\.\d+/)
  await expect(header.getByRole('button', { name: 'Menu' })).toBeVisible()
  // The bar must not cover the end of the page.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const footer = (await page.locator('footer').boundingBox())!
  const barBox = (await bar.boundingBox())!
  expect(footer.y + footer.height).toBeLessThanOrEqual(barBox.y + 1)
})

const MORE_LINKS = ['Checklist', 'Campaign', 'Atlas Tree', ...(FARM_PUBLIC ? ['Farm'] : []), 'Start here', 'Trade search', "What's new", 'Methodology']

test('More opens Progression first, the other guides, and Search', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  const bar = tabBar(page)
  await expect(bar.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  await bar.getByRole('button', { name: 'More' }).click()
  const sheet = page.getByRole('region', { name: 'More' })
  await expect(sheet.getByRole('link')).toHaveText(MORE_LINKS)
  await expect(sheet.getByRole('button', { name: 'Search' })).toBeVisible()
  await sheet.getByRole('link', { name: 'Atlas Tree' }).click()
  await expect(page).toHaveURL(/atlas/)
  await expect(sheet).toBeHidden()
  // Campaign and the Atlas belong to Progress, so that tab stays current there.
  await expect(bar.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  await expect(bar.getByRole('button', { name: 'More' })).not.toHaveAttribute('aria-current', /.+/)
})

test('More is current on the pages no tab covers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of ['start/', 'trade/', 'whats-new/', 'methodology/']) {
    await page.goto(path)
    const bar = tabBar(page)
    await expect(bar.getByRole('button', { name: 'More' })).toHaveAttribute('aria-current', 'page')
    await expect(bar.locator('a[aria-current]')).toHaveCount(0)
  }
})

for (const width of [280, 320, 390]) {
  test(`every route is one tap from the tab bar or its More sheet at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('builds/')
    const bar = tabBar(page)
    await bar.getByRole('button', { name: 'More' }).click()
    const sheet = page.getByRole('region', { name: 'More' })
    const paths = await page
      .locator('nav[aria-label="Tools"] a, #more-sheet a')
      .evaluateAll((els) => els.map((a) => new URL((a as HTMLAnchorElement).href).pathname))
    // The Home tab's path is the site root, whatever base path the build uses.
    const base = (await bar.getByRole('link', { name: 'Home' }).evaluate((a) => new URL((a as HTMLAnchorElement).href).pathname)).replace(/\/+$/, '')
    const hrefs = paths.map((p) => p.slice(base.length).replace(/\/+$/, '') || '/')
    for (const route of ['/', '/checklist', '/campaign', '/atlas', '/character', '/builds', '/start', '/trade', '/whats-new', '/methodology']) {
      expect(hrefs, route).toContain(route)
    }
    // The last link sits fully above the tab bar, reachable by scrolling the sheet if needed.
    const last = sheet.getByRole('link').last()
    await last.scrollIntoViewIfNeeded()
    const lastBox = (await last.boundingBox())!
    const barBox = (await bar.boundingBox())!
    expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(barBox.y + 1)
    expect(lastBox.height).toBeGreaterThanOrEqual(44)
  })
}

test('tablets (980px and below) get the tab bar; the header links and search hide', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1024 })
  await page.goto('campaign/')
  const bar = tabBar(page)
  await expect(bar).toBeVisible()
  await expect(bar.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  const header = page.getByRole('navigation', { name: 'Primary' })
  await expect(header.getByRole('link', { name: 'Campaign' })).toBeHidden()
  await expect(header.getByRole('button', { name: 'Search' })).toBeHidden()
  for (const box of await Promise.all((await bar.locator('a, button').all()).map((el) => el.boundingBox()))) {
    expect(box!.height).toBeGreaterThanOrEqual(44)
  }
})

test('the tool tab bar is absent on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('')
  await expect(tabBar(page)).toBeHidden()
  const header = page.getByRole('navigation', { name: 'Primary' })
  await expect(header.getByRole('link')).toContainText(['Start here', 'Campaign', 'Builds', 'Character'])
  // Home is no tool's page, so no header link is marked current there.
  await expect(header.locator('[aria-current]')).toHaveCount(0)
  await expect(header.getByRole('button', { name: 'Search' })).toBeVisible()
  await header.getByRole('button', { name: 'Endgame' }).click()
  await expect(header.getByRole('link', { name: 'Atlas Tree' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Checklist' })).toBeVisible()
})

test('desktop: Start here is current on /start, and the Endgame button on its pages', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('start/')
  const header = page.getByRole('navigation', { name: 'Primary' })
  await expect(header.getByRole('link', { name: 'Start here' })).toHaveAttribute('aria-current', 'page')
  await expect(header.getByRole('button', { name: 'Endgame' })).not.toHaveAttribute('aria-current', /.+/)
  await page.goto('checklist/')
  await expect(header.getByRole('button', { name: 'Endgame' })).toHaveAttribute('aria-current', 'true')
  await expect(header.getByRole('link', { name: 'Start here' })).not.toHaveAttribute('aria-current', /.+/)
})

test('compact mode hides the tab bar and keeps the header icons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('?compact=1')
  await expect(tabBar(page)).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Character' })).toBeVisible()
})

test('focus order is header, then main, then the tab bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  const order = await page.evaluate(() => {
    const header = document.querySelector('header.site-header')!
    const main = document.querySelector('main')!
    const bar = document.querySelector('nav[aria-label="Tools"]')!
    const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    return follows(header, main) && follows(main, bar)
  })
  expect(order).toBe(true)
})

test('the phone patch notice is one short line and its ⓘ opens the full note', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  const banner = page.locator('.patch-banner p')
  await expect(banner).toContainText('community data')
  await page.getByRole('button', { name: 'About patch data' }).click()
  await expect(page.getByRole('region', { name: 'What changed' })).toContainText('unverified/conflicting')
})

for (const width of [280, 320, 390]) {
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    for (const path of ['', 'start/', 'campaign/', 'builds/', 'character/']) {
      await page.goto(path)
      await expect(tabBar(page)).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    }
  })
}

test('the stage picker saves a stage, collapses, and can be changed', async ({ page }) => {
  await page.goto('')
  // Home no longer asks: the picker lives on /start and Home only echoes a saved choice.
  await expect(page.getByRole('heading', { name: 'Where are you right now?' })).toHaveCount(0)
  await page.goto('start/')
  await page.getByRole('button', { name: /In the campaign/ }).click()
  await expect(page.getByTestId('stage-summary')).toContainText('In the campaign')
  await page.reload()
  await expect(page.getByTestId('stage-summary')).toContainText('In the campaign')
  await page.getByTestId('stage-summary').getByRole('button', { name: 'change' }).click()
  await expect(page.getByRole('heading', { name: 'Where are you right now?' })).toBeVisible()
  await page.goto('')
  await expect(page.getByRole('heading', { name: 'Where are you right now?' })).toHaveCount(0)
})

test('Brand new opens /start, and Go to Act 1 lands on the campaign', async ({ page }) => {
  await page.goto('start/')
  await page.getByRole('link', { name: /I'm brand new/ }).click()
  await expect(page).toHaveURL(/start/)
  await expect(page.getByRole('heading', { name: '1. Pick a class' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to Act 1' }).click()
  await expect(page).toHaveURL(/campaign/)
})
