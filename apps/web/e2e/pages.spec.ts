import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

/**
 * Ctrl+K once the page has hydrated. Not retried: the shortcut toggles, so a
 * second press would close a palette that was only slow to load.
 */
async function openSearch(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  const input = page.getByPlaceholder(/Search steps/)
  await expect(input).toBeVisible()
  return input
}

const ROUTES = [
  { path: '', heading: /Path of Exile 2/ },
  { path: 'reliquary/', heading: 'Campaign Reliquary' },
  { path: 'checklist/', heading: 'Progression Checklist' },
  { path: 'atlas/', heading: /Atlas/ },
  { path: 'dashboard/', heading: FARM_PUBLIC ? /Dashboard/ : /Farming Strategies/ },
  { path: 'character/', heading: /Character/ },
  { path: 'methodology/', heading: /About the data/ },
]

for (const scheme of ['dark', 'light'] as const) {
  for (const { path, heading } of ROUTES) {
    test(`/${path} renders in ${scheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1, name: heading }).first()).toBeVisible()
      // Nothing may scroll the page sideways on a phone.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(1)
    })
  }
}

// The local server must resolve the same RSC segment files Cloudflare does (DX-02).
for (const { path } of ROUTES) {
  test(`/${path} loads with no 404s`, async ({ page }) => {
    const failed: string[] = []
    page.on('response', (r) => {
      if (r.status() === 404) failed.push(r.url())
    })
    page.on('console', (m) => {
      if (m.type() === 'error' && /404/.test(m.text())) failed.push(m.text())
    })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(failed).toEqual([])
  })
}

test('ticking the next step on the checklist survives a reload', async ({ page }) => {
  await page.goto('checklist/')
  const title = page.locator('#next-step-title')
  const first = await title.textContent()
  await page.getByRole('button', { name: /Mark done/ }).click()
  await expect(title).not.toHaveText(first!)
  const second = await title.textContent()
  await page.reload()
  await expect(title).toHaveText(second!)
  // Saved under the long-standing progress key, which must never change.
  const saved = await page.evaluate(() => localStorage.getItem('poe2-endgame-companion:v1'))
  expect(saved).toContain('"completedStepIds":[')
})

test('home module cards show live progress', async ({ page }) => {
  await page.goto('')
  const steps = page.locator('[data-tool-status="checklist"]')
  await expect(page.locator('[data-tool-status="campaign"]')).toHaveText(/^0 \/ \d+ steps$/)
  await expect(steps).toHaveText(/^0 \/ \d+ steps$/)
  await expect(page.locator('[data-tool-status="dashboard"]')).toHaveCount(FARM_PUBLIC ? 1 : 0)
  if (FARM_PUBLIC) await expect(page.locator('[data-tool-status="dashboard"]')).toHaveText('Pick a strategy')
  await page.goto('checklist/')
  const next = page.locator('#next-step-title')
  const before = await next.textContent()
  await page.getByRole('button', { name: /Mark done/ }).click()
  await expect(next).not.toHaveText(before!)
  await page.goto('')
  await expect(steps).toHaveText(/^1 \/ \d+ steps$/)
})

test('a same-page search result switches the dashboard to its tab', async ({ page }) => {
  test.skip(!FARM_PUBLIC, 'Farm is on hold (src/lib/farmAvailability.ts); this runs again when it returns')
  await page.goto('dashboard/')
  await (await openSearch(page)).fill('Xesht')
  await page.getByRole('dialog').getByText('Xesht').first().click()
  await expect(page.locator('#xesht')).toBeVisible()
})

test('a cross-page search result lands on its section', async ({ page }) => {
  await page.goto('')
  if (FARM_PUBLIC) {
    await (await openSearch(page)).fill('Xesht')
    await page.getByRole('dialog').getByText('Xesht').first().click()
    await expect(page).toHaveURL(/dashboard\/?#xesht/)
    await expect(page.locator('#xesht')).toBeVisible()
    return
  }
  await (await openSearch(page)).fill('Ziggurat Refuge')
  await page.getByRole('dialog').getByText('Open your first map from the Ziggurat Refuge').first().click()
  await expect(page).toHaveURL(/checklist\/?#step-campaign-end/)
  await expect(page.locator('#step-campaign-end')).toBeVisible()
})

test('the Farm list: ten ranked strategies, no planner, and saved farm data untouched', async ({ page }) => {
  test.skip(FARM_PUBLIC, 'only while the planner is on hold')
  const saved = JSON.stringify({ version: 1, farm: { loadouts: {}, current: 'abyss-amanamu' }, dashboard: { lastQuizAnswers: {}, pinnedStrategyId: 'ritual-city' } })
  await page.goto('')
  await page.evaluate((v) => localStorage.setItem('poe2-endgame-companion:v1', v), saved)
  // Direct URL, an old planner hash, a Quick Pick hash and an old dashboard reference (a search result's) hash.
  for (const path of ['dashboard/', 'dashboard/#farm-abyss-amanamu', 'dashboard/#quick-abyss', 'dashboard/#xesht']) {
    await page.goto(path)
    await expect(page.getByTestId('farm-list').locator('ol > li')).toHaveCount(10)
    await expect(page.getByTestId('quick-picks')).toHaveCount(0)
    await expect(page.getByTestId('farm-setup')).toHaveCount(0)
    await expect(page.getByRole('tablist')).toHaveCount(0)
    await expect(page.locator('#xesht')).toHaveCount(0)
  }
  const after = JSON.parse((await page.evaluate(() => localStorage.getItem('poe2-endgame-companion:v1')))!)
  expect(after.farm).toMatchObject({ current: 'abyss-amanamu' })
  expect(after.dashboard).toMatchObject({ pinnedStrategyId: 'ritual-city' })
  await page.getByTestId('farm-hold').getByRole('link', { name: 'Open the checklist' }).click()
  await expect(page).toHaveURL(/checklist\/?$/)
})

test('typing while the search dialog loads loses no letters', async ({ page }) => {
  await page.goto('')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  await page.keyboard.type('Vaal Temple', { delay: 15 })
  await expect(page.getByPlaceholder(/Search steps/)).toHaveValue('Vaal Temple')
})

test('search finds a farming strategy and lands on it, but no bosses', async ({ page }) => {
  test.skip(FARM_PUBLIC, 'only while the planner is on hold')
  await page.goto('')
  const search = await openSearch(page)
  await search.fill('Xesht')
  await expect(page.getByRole('dialog').locator('a[href*="dashboard"]')).toHaveCount(0)
  await search.fill('Vaal Temple')
  await page.getByRole('dialog').getByText("Atziri's Temple (Vaal Temple)").first().click()
  await expect(page).toHaveURL(/dashboard\/?#vaal-temple-atziri/)
  await expect(page.locator('#vaal-temple-atziri')).toBeInViewport()
})

test('Farm is in the More sheet, footer and 404, not the header', async ({ page, isMobile }) => {
  test.skip(FARM_PUBLIC, 'only while the planner is on hold')
  await page.goto('')
  await expect(page.locator('header a[href*="dashboard"]')).toHaveCount(0)
  await expect(page.locator('footer a[href*="dashboard"]')).toHaveCount(1)
  if (isMobile) {
    await page.getByRole('navigation', { name: 'Tools' }).getByRole('button', { name: 'More' }).click()
    await expect(page.getByRole('region', { name: 'More' }).getByRole('link', { name: 'Farm', exact: true })).toBeVisible()
  }
  await page.goto('no-such-page/')
  await expect(page.locator('main a[href*="dashboard"]')).toHaveCount(1)
})
