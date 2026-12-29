import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

/** Phones keep the filters behind one button; wider screens always show them. */
async function openFilters(page: Page) {
  const button = page.getByRole('button', { name: /^Filters/ })
  if ((await button.isVisible()) && (await button.getAttribute('aria-expanded')) === 'false') await button.click()
}

test('build filters combine, guide links work and a snapshot remains selectable', async ({ page }) => {
  await page.goto('builds/')
  const cards = page.getByTestId('build-card')
  await expect(cards.first()).toContainText('Fubgun')
  await expect(cards.first().getByRole('link', { name: 'Open guide' })).toHaveAttribute('href', /mobalytics\.gg\/poe-2\/builds\//)

  await openFilters(page)
  await page.getByLabel('Stage').selectOption('bis')
  await expect(page.getByTestId('empty-hint')).toContainText('No best-in-slot entries are verified')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await page.getByLabel('Stage').selectOption('endgame')
  await page.getByLabel('Class').selectOption('Druid')
  await expect(page.getByTestId('result-count')).toContainText('1 build')
  await expect(cards.first()).toContainText('Level 90')
  await page.getByRole('button', { name: 'Use this build' }).click()
  await expect(page.getByTestId('chosen-build')).toContainText('Detonate Dead')
  await page.reload()
  await expect(page.getByTestId('chosen-build')).toContainText('Detonate Dead')
})

test('Start links to campaign guides and old easy-start URLs exclude level 96 snapshots', async ({ page }) => {
  await page.goto('start/')
  await page.getByRole('link', { name: 'See starter guides' }).click()
  await expect(page).toHaveURL(/builds\/?\?leaguestart=1$/)
  await expect(page.getByLabel('Good for league start')).toBeChecked()
  await expect(page.getByTestId('build-card')).toHaveCount(5)
  await expect(page.getByRole('link', { name: 'View PoB snapshot' })).toHaveCount(0)

  await openFilters(page)
  await page.getByLabel('Stage').selectOption('endgame')
  await expect(page.getByLabel('Good for league start')).not.toBeChecked()
  await expect(page.getByText('Level 96', { exact: false }).first()).toBeVisible()

  await page.goto('builds/?difficulty=easy&leaguestart=1')
  await expect(page.getByLabel('Difficulty')).toHaveValue('easy')
  await expect(page.getByLabel('Good for league start')).toBeChecked()
  await expect(page.getByTestId('build-card').filter({ hasText: 'Level 96' })).toHaveCount(0)
})

test('catalog and filter controls fit narrow and desktop viewports', async ({ page }) => {
  await page.goto('builds/')
  for (const width of [360, 390, 412, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await openFilters(page)
    await expect(page.getByLabel('Stage')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  }
})

test('Analyze in Character opens a verified snapshot in the Builds tab', async ({ page }) => {
  // #247: counts the moments the open build has no heading. The loading card's one must stay until the results bring theirs.
  await page.addInitScript(() => {
    const w = window as unknown as { headingGaps: number; loadingWidth: number }
    w.headingGaps = 0
    w.loadingWidth = 0
    let named = false
    new MutationObserver(() => {
      const slot = document.querySelector('[data-testid="reference-slot"]')
      const has = [...(slot?.querySelectorAll('h1') ?? [])].some((h) => h.textContent?.startsWith('Fire Trap'))
      if (named && !has) w.headingGaps++
      named = has
      if (slot?.querySelector('.skeleton')) w.loadingWidth = Math.max(w.loadingWidth, document.documentElement.scrollWidth)
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto('builds/')
  await expect(page.getByTestId('analyze-build')).toHaveCount(5)
  await page.getByTestId('build-card').filter({ hasText: 'Fire Trap' }).getByTestId('analyze-build').click()
  await expect(page).toHaveURL(/character\/?#slot=reference$/)
  const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem('poe2c.character.reference.v1') ?? 'null'))
  expect(stored).toMatchObject({ source: 'catalog', id: 'catalog-shadow-fire-trap-22', guideUrl: 'https://poe2db.tw/pob/QAHbeipJUr' })
  expect(page.url()).not.toContain(stored.pobCode.slice(0, 20))
  // The results' own heading, which adds the class and level to the name the loading card shows.
  await expect(page.getByTestId('reference-slot').getByTestId('char-banner')).toContainText('Fire Trap', { timeout: 30_000 })
  expect(await page.evaluate(() => (window as unknown as { headingGaps: number }).headingGaps)).toBe(0)
  const loadingWidth = await page.evaluate(() => (window as unknown as { loadingWidth: number }).loadingWidth)
  expect(loadingWidth).toBeGreaterThan(0)
  expect(loadingWidth, 'the loading state scrolls sideways').toBeLessThanOrEqual(page.viewportSize()!.width + 1)
})
