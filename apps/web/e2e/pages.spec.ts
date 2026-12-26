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
  { path: 'dashboard/', heading: FARM_PUBLIC ? /Dashboard/ : /Start your endgame/ },
  { path: 'character/', heading: /Character/ },
  { path: 'methodology/', heading: /How the analysis works/ },
  { path: 'whats-new/', heading: /What’s new/ },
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
  await page.getByRole('button', { name: /Mark done/ }).click()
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
  await page.getByRole('dialog').getByText('Finish campaign, enter the Ziggurat Refuge').first().click()
  await expect(page).toHaveURL(/checklist\/?#step-campaign-end/)
  await expect(page.locator('#step-campaign-end')).toBeVisible()
})

test('Farm on hold: search and old dashboard links show only the short endgame page', async ({ page }) => {
  test.skip(FARM_PUBLIC, 'only while Farm is on hold')
  await page.goto('')
  const search = await openSearch(page)
  for (const q of ['Xesht', 'Abyss', 'Delirium']) {
    await search.fill(q)
    await expect(page.getByRole('dialog').locator('a[href*="dashboard"]')).toHaveCount(0)
  }
  // Direct URL, an old planner hash, a Quick Pick hash and an old dashboard reference (a search result's) hash.
  for (const path of ['dashboard/', 'dashboard/#farm-abyss-amanamu', 'dashboard/#quick-abyss', 'dashboard/#xesht']) {
    await page.goto(path)
    await expect(page.getByTestId('farm-hold')).toBeVisible()
    await expect(page.getByTestId('quick-picks')).toHaveCount(0)
    await expect(page.getByTestId('farm-setup')).toHaveCount(0)
    await expect(page.getByRole('tablist')).toHaveCount(0)
    await expect(page.locator('#xesht')).toHaveCount(0)
  }
  await page.getByTestId('farm-hold').getByRole('link', { name: 'Open the checklist' }).click()
  await expect(page).toHaveURL(/checklist\/?$/)
  await page.goto('dashboard/')
  await page.getByTestId('farm-hold').getByRole('link', { name: 'Open the Atlas planner' }).click()
  await expect(page).toHaveURL(/atlas\/?$/)
})

test('Farm on hold: no Farm link in the header, More sheet, footer or 404', async ({ page, isMobile }) => {
  test.skip(FARM_PUBLIC, 'only while Farm is on hold')
  await page.goto('')
  await expect(page.locator('header a[href*="dashboard"], nav a[href*="dashboard"], footer a[href*="dashboard"], main a[href*="dashboard"]')).toHaveCount(0)
  if (isMobile) {
    await page.getByRole('navigation', { name: 'Tools' }).getByRole('button', { name: 'More' }).click()
    const more = page.getByRole('region', { name: 'More' })
    await expect(more.getByRole('link', { name: 'Atlas Tree' })).toBeVisible()
    await expect(more.locator('a[href*="dashboard"]')).toHaveCount(0)
  }
  await page.goto('no-such-page/')
  await expect(page.locator('a[href*="dashboard"]')).toHaveCount(0)
})
