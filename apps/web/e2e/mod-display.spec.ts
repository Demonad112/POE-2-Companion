import type { Page } from '@playwright/test'
import { mainPayload } from './main-payload'
import { expect, openTab, test } from './fixtures'

/**
 * Unique/corrupted mods have no craftable ladder; their text comes from mod-display.json,
 * fetched only when a character has one. The main build has none, so one jewel's mods are replaced by a unique's.
 */
const fixture = structuredClone(mainPayload) as unknown as { charModel: { jewels: { itemData: { mods?: Record<string, unknown> } }[] } }
// A code gives the jewel's lines as text only, so its mods are stated as the poe.ninja id the page must render.
fixture.charModel.jewels[0]!.itemData.mods = { explicit: [{ id: 'UniqueCharmIgniteEnemiesInPresence1', stats: {} }] }
const body = JSON.stringify(fixture)

const TEXT = /Creates Ignited Ground for 4 seconds/
const RAW_ID = /UniqueCharmIgniteEnemiesInPresence1/

// The service worker would answer from cache and bypass the mod-display.json routes below.
test.use({ serviceWorkers: 'block' })

/** Rendered text only: the pasted JSON in the import box carries the raw id too. */
const shown = (page: Page, text: RegExp) => page.getByText(text).and(page.locator(':not(textarea)'))

async function importCharacter(page: Page) {
  const box = page.locator('main details').first()
  if ((await box.getAttribute('open')) === null) await page.getByText('Load another character').click()
  // The character JSON goes in the paste box: the poe.ninja URL tab is hidden while poe.ninja blocks imports (F10),
  // and the JSON is the same model the proxy would return.
  await page.getByLabel('PoB code, build link or character JSON').fill(body)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  // The name heading is on Overview; a second import keeps the tab from the URL hash.
  await openTab(page, 'overview')
  await expect(page.locator('[data-verdict-plate] .vp-who', { hasText: 'Main' }).first()).toBeVisible({ timeout: 30_000 })
  // The mod text is fetched when a tab that shows it (Gear, Damage, Advanced) opens, not on import.
  await openTab(page, 'advanced')
  // The tab body is a lazy chunk: wait for it, or the details below mount after they are opened.
  await expect(page.getByRole('heading', { name: 'Advanced', level: 2 })).toBeVisible()
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
}

/** A late re-render (the mod text arriving, a retry) can close the details opened above, so reopen until shown. */
async function expectShown(page: Page, text: RegExp) {
  await expect(async () => {
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
    await expect(shown(page, text)).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 10_000 })
}

test('a unique mod shows its text, and still does after a second import in the same tab', async ({ page }) => {
  let fetches = 0
  await page.route(/mod-display\.json/, (r) => {
    fetches++
    return r.fallback()
  })
  await page.goto('character/')
  await importCharacter(page)
  await expectShown(page, TEXT)
  await expect(shown(page, RAW_ID)).toHaveCount(0)

  await importCharacter(page)
  await expectShown(page, TEXT)
  await expect(shown(page, RAW_ID)).toHaveCount(0)
  expect(fetches, 'the latch fetches the text once, not per import').toBe(1)
})

test('a failed mod-text fetch is retried once, so a blip does not leave raw ids', async ({ page }) => {
  let fetches = 0
  await page.route(/mod-display\.json/, (r) => (++fetches === 1 ? r.fulfill({ status: 500, body: 'x' }) : r.fallback()))
  await page.goto('character/')
  await importCharacter(page)
  await expectShown(page, TEXT)
  expect(fetches).toBe(2)
})

test('when the mod text stays unavailable, the page falls back to the raw id and stops retrying', async ({ page }) => {
  let fetches = 0
  await page.route(/mod-display\.json/, (r) => {
    fetches++
    return r.fulfill({ status: 500, body: 'x' })
  })
  await page.goto('character/')
  await importCharacter(page)
  await expectShown(page, RAW_ID)
  await page.waitForTimeout(3_500)
  expect(fetches).toBe(2)
})
