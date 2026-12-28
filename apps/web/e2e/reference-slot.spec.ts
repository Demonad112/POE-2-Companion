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
  await expect(slot.getByRole('heading', { name: 'Builds', exact: true })).toBeVisible()
  await expect(slot.getByTestId('build-row')).toHaveCount(5)
  await expect(slot.getByTestId('build-row').first().locator('.grade-mark')).toHaveCount(3)
  const switcher = page.getByRole('group', { name: 'Character slot' })
  await expect(switcher.getByRole('button', { name: 'Builds' })).toHaveAttribute('aria-pressed', 'true')
  await expect(switcher.getByRole('button', { name: 'Compare' })).toBeEnabled()

  await slot.getByLabel('Or paste your own build code').fill(`  ${mainCode}\n`)
  await slot.getByRole('button', { name: 'Analyse this code' }).click()
  await expect(slot.locator('#verdict-title')).toHaveText(/^[A-Z].+\.$/, { timeout: 30_000 })
  await expect(slot.getByText('Health checks')).toBeVisible()
  // A reference keeps no history, so it has no Progress tab and offers no share link.
  await expect(slot.getByRole('tab', { name: 'Progress' })).toHaveCount(0)
  await expect(slot.getByRole('button', { name: /Copy link/ })).toHaveCount(0)
  expect(page.url()).not.toContain(mainCode.slice(0, 40))
  expect(page.url()).toMatch(/#slot=reference$/)
  expect(await page.evaluate(dump, Object.keys(PERSONAL))).toEqual(PERSONAL)

  // A bad paste keeps the current reference.
  await slot.getByRole('button', { name: 'Change build' }).click()
  await slot.getByLabel('Or paste your own build code').fill('not a build code')
  await slot.getByRole('button', { name: 'Analyse this code' }).click()
  await expect(slot.getByRole('alert').filter({ hasText: 'does not look like a PoB2 code' })).toBeVisible()
  await expect(slot.locator('#verdict-title')).toBeVisible()

  // A refresh keeps it (same tab), then Close build goes back to the list, still on Builds.
  await page.reload()
  await expect(page.getByTestId('reference-slot').locator('#verdict-title')).toBeVisible({ timeout: 30_000 })
  await slot.getByRole('button', { name: 'Change build' }).click()
  await slot.getByRole('button', { name: 'Close build' }).click()
  await expect(switcher.getByRole('button', { name: 'Builds' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('build-row').first()).toBeVisible()
  expect(await page.evaluate(() => window.sessionStorage.getItem('poe2c.character.reference.v1'))).toBeNull()
  expect(await page.evaluate(dump, Object.keys(PERSONAL))).toEqual(PERSONAL)
})

// CHAR-7: one header, and the answer on the first screen: verdict and grades everywhere, the first fix too on a desktop.
for (const build of ['Fire Trap', 'Detonate Dead']) {
  test(`first screen of a build: the verdict and grades (${build}, CHAR-7)`, async ({ page, isMobile }) => {
    await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    // The fixture answers the engine files with a 404, and a failed engine opens its notice above the verdict. Held here, it stays loading, as on the site.
    await page.route(/\/pob-calc\//, () => {})
    await page.goto('character/#slot=reference')
    const slot = page.getByTestId('reference-slot')
    await slot.getByRole('button', { name: `Analyse ${build}` }).click()
    await expect(slot.locator('#verdict-title:not(.sr-only)')).toBeVisible({ timeout: 30_000 })
    await expect(slot.locator('[data-next-steps]:not([data-pending])')).toBeVisible({ timeout: 30_000 })
    await expect(slot.getByRole('heading', { level: 1 })).toHaveCount(1)
    const bottom = async (sel: string) => {
      const box = (await slot.locator(sel).first().boundingBox())!
      return box.y + box.height
    }
    // The phone's tab bar covers the foot of the screen.
    const fold = isMobile ? (await page.getByRole('navigation', { name: 'Tools', exact: true }).boundingBox())!.y : 900
    for (const axis of ['defence', 'gear', 'damage']) expect(await bottom(`[data-seal="${axis}"]`), axis).toBeLessThanOrEqual(fold)
    if (!isMobile) expect(await bottom('[data-step-area]')).toBeLessThanOrEqual(fold)
    await expect(slot).not.toContainText(/\byour\b(?! (browser|own))/i)
  })
}

test('a build fits a 280px screen (CHAR-7)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone width only')
  await page.setViewportSize({ width: 280, height: 700 })
  await page.goto('character/#slot=reference')
  await page.getByRole('button', { name: 'Analyse Fire Trap' }).click()
  await expect(page.getByTestId('reference-slot').getByTestId('resistances')).toBeVisible({ timeout: 30_000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(280)
})

test("a health check's link opens the build's own tab", async ({ page }) => {
  await page.goto('character/#slot=reference')
  const slot = page.getByTestId('reference-slot')
  await slot.getByRole('button', { name: 'Analyse Fire Trap' }).click()
  await expect(slot.locator('[data-star="fire"]')).toBeVisible({ timeout: 30_000 })
  await slot.locator('[data-star="fire"]').click()
  await slot.getByRole('link', { name: 'See defences' }).click()
  await expect(slot.getByRole('tab', { name: 'Defence' })).toHaveAttribute('aria-selected', 'true')
  await expect(slot.locator('#defence-checklist')).toBeVisible()
  await slot.getByRole('tab', { name: 'Overview' }).click()
  await slot.locator('[data-star="damage"]').click()
  await slot.getByRole('link', { name: 'See damage' }).click()
  await expect(slot.getByRole('tab', { name: 'Damage' })).toHaveAttribute('aria-selected', 'true')
  // The address keeps naming the slot, so a reload stays on Builds.
  await expect(page).toHaveURL(/#slot=reference$/)
})

test('the switcher fits a 360px phone and the paste box is reachable', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone width only')
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('character/#slot=reference')
  const switcher = page.getByRole('group', { name: 'Character slot' })
  const box = (await switcher.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
  await expect(page.getByLabel('Or paste your own build code')).toBeVisible()
})

// B6 (A11, A12, A15): Compare is always open; once both sides have an analysis it lines the two up with text differences,
// and fits a phone without sideways scrolling.
test('Compare lines up your character and a pasted build once both are analysed', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 740 })
  await page.goto(`character/#pob=${mainCode}`)
  await expect(page.locator('#verdict-title').first()).toHaveText(/^[A-Z].+\.$/, { timeout: 30_000 })
  const switcher = page.getByRole('group', { name: 'Character slot' })
  const compare = switcher.getByRole('button', { name: 'Compare' })

  await switcher.getByRole('button', { name: 'Builds' }).click()
  const slot = page.getByTestId('reference-slot')
  await slot.getByLabel('Or paste your own build code').fill(mainCode)
  await slot.getByRole('button', { name: 'Analyse this code' }).click()
  await expect(slot.locator('#verdict-title')).toBeVisible({ timeout: 30_000 })
  await compare.click()

  const view = page.getByTestId('compare-both')
  await expect(view).toBeVisible()
  await expect(compare).toHaveAttribute('aria-pressed', 'true')
  const shown = view.getByRole('table')
  await expect(shown.getByText(/levels? \(context\)/)).toBeVisible()
  await expect(shown.getByText('Fire resistance')).toBeVisible()
  await expect(shown.getByText('Energy shield')).toBeVisible()
  await expect(shown.getByText('Largest hit survived')).toBeVisible()
  // The same build on both sides: every comparable figure is even, never a fabricated gap.
  await expect(view.getByText(/build higher|yours higher/)).toHaveCount(0)
  await expect(view.getByTestId('compare-verdict')).toHaveText('Even on every figure both sides report.')
  expect(page.url()).not.toContain(mainCode.slice(0, 40))

  if (isMobile) {
    const box = (await shown.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(360)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }

  // With the build closed there is nothing to compare: the tab stays open and asks for a pick.
  await switcher.getByRole('button', { name: 'Builds' }).click()
  await slot.getByRole('button', { name: 'Change build' }).click()
  await slot.getByRole('button', { name: 'Close build' }).click()
  await compare.click()
  await expect(view).toHaveCount(0)
  await expect(page.getByLabel('Compare with')).toHaveValue('')
})

// The simpler site, batch 1: the five listed builds open and compare without leaving Character.
test('a listed build opens under its own name, compares, and leaves localStorage byte-for-byte unchanged', async ({ page }) => {
  await page.goto(`character/#pob=${mainCode}`)
  await expect(page.locator('[data-next-steps]:not([data-pending])')).toBeVisible({ timeout: 30_000 })
  const saved = () => page.evaluate(() => JSON.stringify(Object.entries(window.localStorage).sort()))
  const before = await saved()

  const switcher = page.getByRole('group', { name: 'Character slot' })
  await switcher.getByRole('button', { name: 'Builds' }).click()
  const slot = page.getByTestId('reference-slot')
  // The switcher was tapped below the results: the tab still opens at its top.
  await expect(slot.getByRole('heading', { level: 1, name: 'Builds' })).toBeInViewport()
  await slot.getByRole('button', { name: 'Analyse Fire Trap' }).click()
  await expect(slot.getByRole('heading', { level: 1, name: 'Fire Trap' })).toBeVisible()
  await expect(slot.locator('[data-verdict-plate] .vp-who', { hasText: 'Fire Trap' }).first()).toBeVisible({ timeout: 30_000 })

  // Compare from the list replaces the open build and names the new one, never the old.
  await slot.getByRole('button', { name: 'Change build' }).click()
  await slot.getByRole('button', { name: 'Compare Detonate Dead' }).click()
  await expect(switcher.getByRole('button', { name: 'Compare' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/#slot=compare$/)
  const view = page.getByTestId('compare-both')
  await expect(view.getByRole('heading', { name: /and Detonate Dead$/ })).toBeVisible({ timeout: 30_000 })
  await expect(view).not.toContainText('Fire Trap')
  // It opens on the biggest gap, and the first row is that gap (CHAR-3).
  await expect(view.getByTestId('compare-verdict')).toHaveText(/^Biggest gap: /)

  // And from the picker.
  await page.getByLabel('Compare with').selectOption({ value: 'build:catalog-shadow-fire-trap-22' })
  await expect(view.getByRole('heading', { name: /and Fire Trap$/ })).toBeVisible({ timeout: 30_000 })
  expect(await saved()).toBe(before)
})

test('Compare with no character loaded says so and can load the example', async ({ page }) => {
  await page.goto('character/#slot=compare')
  const panel = page.getByTestId('compare-panel')
  await expect(panel.getByRole('button', { name: 'Load your character' })).toBeVisible()
  await panel.getByRole('button', { name: 'Try an example character' }).click()
  const picker = page.getByLabel('Compare with')
  await expect(picker).toBeVisible({ timeout: 30_000 })
  // Nothing is picked for the player, and the example's own build comes last.
  await expect(picker).toHaveValue('')
  await expect(picker.locator('option').last()).toContainText('Detonate Dead')
})
