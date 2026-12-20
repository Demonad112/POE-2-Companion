import { mainCode } from './main-payload'
import { expect, test } from './fixtures'

// B5 (A05–A08, A15, A16): the reference slot is only for looking. Seeded personal data keeps its exact bytes through
// a reference paste, a full analysis, a bad paste and a clear; the code never reaches the URL.

const PERSONAL: Record<string, string> = {
  'poe2-endgame-companion:recent-characters:v1': '[{"url":"","key":"acct/Me","name":"Me","className":null,"level":90,"grade":null,"topFix":null,"at":"2026-12-01T00:00:00.000Z"}]',
  'poe2-constellation': '{"v":1,"records":[]}',
  'poe2c.itemBuilder.v1': '{}',
  'poe2-targets': '[]',
}

const dump = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, window.localStorage.getItem(k)]))

test('a pasted reference build analyses on its own and leaves the saved character byte-for-byte unchanged', async ({ page }) => {
  await page.addInitScript((seed) => {
    if (window.localStorage.getItem('e2e-seeded')) return
    window.localStorage.setItem('e2e-seeded', '1')
    for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, v)
  }, PERSONAL)
  await page.goto('character/#slot=reference')
  const slot = page.getByTestId('reference-slot')
  await expect(slot.getByRole('heading', { name: 'No reference build loaded' })).toBeVisible()
  const switcher = page.getByRole('group', { name: 'Character slot' })
  await expect(switcher.getByRole('button', { name: 'Reference Build' })).toHaveAttribute('aria-pressed', 'true')
  await expect(switcher.getByRole('button', { name: 'Compare Both' })).toBeDisabled()

  await slot.getByLabel('Paste a PoB2 code to inspect as reference').fill(`  ${mainCode}\n`)
  await slot.getByRole('button', { name: 'Inspect as reference' }).click()
  await expect(slot.locator('#verdict-title')).toHaveText(/^[A-Z].+\.$/, { timeout: 30_000 })
  await expect(slot.getByText('Health checks')).toBeVisible()
  // A reference keeps no history, so it has no Progress tab and offers no share link.
  await expect(slot.getByRole('tab', { name: 'Progress' })).toHaveCount(0)
  await expect(slot.getByRole('button', { name: /Copy link/ })).toHaveCount(0)
  expect(page.url()).not.toContain(mainCode.slice(0, 40))
  expect(page.url()).toMatch(/#slot=reference$/)
  expect(await page.evaluate(dump, Object.keys(PERSONAL))).toEqual(PERSONAL)

  // A bad paste keeps the current reference.
  await slot.getByText('Load a different reference').click()
  await slot.getByLabel('Paste a PoB2 code to inspect as reference').fill('not a build code')
  await slot.getByRole('button', { name: 'Inspect as reference' }).click()
  await expect(slot.getByRole('alert').filter({ hasText: 'does not look like a PoB2 code' })).toBeVisible()
  await expect(slot.locator('#verdict-title')).toBeVisible()

  // A refresh keeps it (same tab), then Clear returns to your own character.
  await page.reload()
  await expect(page.getByTestId('reference-slot').locator('#verdict-title')).toBeVisible({ timeout: 30_000 })
  await page.getByTestId('reference-slot').getByRole('button', { name: 'Clear reference' }).click()
  await expect(switcher.getByRole('button', { name: 'My Character' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => window.sessionStorage.getItem('poe2c.character.reference.v1'))).toBeNull()
  expect(await page.evaluate(dump, Object.keys(PERSONAL))).toEqual(PERSONAL)
})

test('the switcher fits a 360px phone and the paste box is reachable', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone width only')
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('character/#slot=reference')
  const switcher = page.getByRole('group', { name: 'Character slot' })
  const box = (await switcher.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
  await expect(page.getByLabel('Paste a PoB2 code to inspect as reference')).toBeVisible()
})

// B6 (A11, A12, A15): Compare Both opens once both slots have an analysis, lines the two up with text differences,
// and fits a phone without sideways scrolling.
test('Compare Both lines up your character and the reference once both are analysed', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 740 })
  await page.goto(`character/#pob=${mainCode}`)
  await expect(page.locator('#verdict-title').first()).toHaveText(/^[A-Z].+\.$/, { timeout: 30_000 })
  const switcher = page.getByRole('group', { name: 'Character slot' })
  const compare = switcher.getByRole('button', { name: 'Compare Both' })
  await expect(compare).toBeDisabled()

  await switcher.getByRole('button', { name: 'Reference Build' }).click()
  const slot = page.getByTestId('reference-slot')
  await slot.getByLabel('Paste a PoB2 code to inspect as reference').fill(mainCode)
  await slot.getByRole('button', { name: 'Inspect as reference' }).click()
  await expect(slot.locator('#verdict-title')).toBeVisible({ timeout: 30_000 })
  await expect(compare).toBeEnabled()
  await compare.click()

  const view = page.getByTestId('compare-both')
  await expect(view).toBeVisible()
  await expect(compare).toHaveAttribute('aria-pressed', 'true')
  // Phones get stacked rows, wider screens the table; the other layout is hidden.
  const shown = isMobile ? view.getByRole('list', { name: 'Comparison' }) : view.getByRole('table')
  await expect(shown.getByText(/levels? \(context\)/)).toBeVisible()
  await expect(shown.getByText('Fire resistance')).toBeVisible()
  // The same build on both sides: every comparable figure is even, never a fabricated gap.
  await expect(view.getByText(/reference higher|yours higher/)).toHaveCount(0)
  expect(page.url()).not.toContain(mainCode.slice(0, 40))

  if (isMobile) {
    const box = (await view.getByRole('list', { name: 'Comparison' }).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(360)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }

  // Clearing the reference leaves nothing to compare, so the page falls back to your character.
  await switcher.getByRole('button', { name: 'Reference Build' }).click()
  await slot.getByRole('button', { name: 'Clear reference' }).click()
  await expect(switcher.getByRole('button', { name: 'My Character' })).toHaveAttribute('aria-pressed', 'true')
  await expect(compare).toBeDisabled()
})
