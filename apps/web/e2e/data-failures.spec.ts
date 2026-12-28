import { mainCode } from './main-payload'
import { expect, openTab, test } from './fixtures'
import dataVersion from '../../../packages/data/generated/version.json'

/** C2: a data file that fails to load is said out loud, with a retry, and nothing is graded without it. */

async function analyse(page: import('@playwright/test').Page) {
  await page.goto('character/')
  await page.getByLabel('PoB code, build link or character JSON').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()
}

const NO_GEMS = "Not graded, couldn't load gem data"

test('gem data blocked: no gear grade on Overview or Gear, and Retry brings it back', async ({ page }) => {
  await page.route(/pob-skills\.json/, (route) => route.abort())
  await analyse(page)

  const seal = page.locator('[data-seal="gear"]')
  await expect(seal).toContainText(NO_GEMS, { timeout: 30_000 })
  await expect(seal.locator('[data-seal-letter]')).toHaveText('—')
  await openTab(page, 'gear')
  const card = page.locator('[data-gear-review="failed"]')
  await expect(card).toContainText(NO_GEMS)
  await expect(page.getByLabel(/^Gear grade/)).toHaveCount(0)

  await page.unroute(/pob-skills\.json/)
  await card.getByRole('button', { name: 'Retry' }).click()
  await expect(page.locator('[data-gear-review="ready"] [data-seal-letter]').first()).toHaveText('B', { timeout: 30_000 })
  await expect(page.getByTestId('data-failures')).toHaveCount(0)
  await openTab(page, 'overview')
  await expect(seal.locator('[data-seal-letter]')).toHaveText(/^[SABCD]$/)
})

test('monster data blocked: the verdict still settles, one line says why, and Retry grades damage', async ({ page }) => {
  await page.route(/monster-stats\.json/, (route) => route.abort())
  await analyse(page)

  const line = page.getByTestId('data-failures')
  await expect(line).toContainText("Couldn't load monster data", { timeout: 30_000 })
  await expect(page.getByTestId('verdict')).toContainText(/\./, { timeout: 30_000 })
  await expect(page.locator('[data-seal="damage"] [data-seal-letter]')).toHaveText('—')
  await expect(page.locator('[data-seal="damage"]')).toContainText("Not graded, couldn't load monster data")

  await page.unroute(/monster-stats\.json/)
  await line.getByRole('button', { name: 'Retry' }).click()
  await expect(page.locator('[data-seal="damage"] [data-seal-letter]')).toHaveText('B', { timeout: 30_000 })
  await expect(line).toHaveCount(0)
})

test('item and tree data blocked: one line names both', async ({ page }) => {
  await page.route(/(mod-tiers|passive-tree)\.json/, (route) => route.abort())
  await analyse(page)
  const line = page.getByTestId('data-failures')
  await expect(line).toContainText('item data', { timeout: 30_000 })
  await expect(line).toContainText('passive tree')
  await expect(line).toHaveCount(1)
  await expect(page.locator('[data-seal="gear"]')).toContainText("Not graded, couldn't load item data")
})

test('Damage tab: blocked data is not blamed on the code, and Retry reads the skills', async ({ page }) => {
  await page.route(/skill-levels\.json/, (route) => route.abort())
  await analyse(page)
  await openTab(page, 'damage')
  const panel = page.locator('#panel-damage')
  await expect(panel).toContainText('Skill estimates need data that did not load.', { timeout: 30_000 })
  await expect(panel).not.toContainText('could not be read from this code')

  // The Damage tab's own loader leaves with the tab, so wait for the page's loader to have failed too before
  // unblocking: unblocked first, it can load on its own and there is nothing left to retry.
  await openTab(page, 'overview')
  const retry = page.getByTestId('data-failures').getByRole('button', { name: 'Retry' })
  await expect(retry).toBeVisible({ timeout: 30_000 })
  await page.unroute(/skill-levels\.json/)
  await retry.click()
  await openTab(page, 'damage')
  await expect(panel.locator('[data-estimates]')).toBeVisible({ timeout: 30_000 })
})

// The banner and header badge name the data patch; the page header adds the checked patch only when it differs
// (CL11, unit-tested in test/pageHeader.test.tsx).
test('the page header does not repeat the patch the banner names', async ({ page }) => {
  await page.goto('character/')
  await expect(page.locator('header.page-title')).not.toContainText(`Data ${dataVersion.gameVersion}`)
})

test('Home says what its Atlas count covers, and the Atlas tabs add up to it', async ({ page }) => {
  await page.goto('')
  await expect(page.locator('[data-tool-status="atlas"]')).toHaveText('0 / 27 across all Atlas lists')
  await page.goto('atlas/')
  const tabs = page.getByRole('tablist', { name: 'Atlas guide sections' })
  for (const [name, count] of [['Path', '0/14'], ['Memory forks', '0/3'], ['Mechanics', '0/9'], ['Late game', '0/1']] as const) {
    await expect(tabs.getByRole('tab', { name: new RegExp(`^${name}`) })).toContainText(count)
  }
})
