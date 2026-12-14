import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mainCode } from './main-payload'
import { expect, openTab, test } from './fixtures'

/** Same condition as POB_CALC_AVAILABLE in src/lib/pobEngineBrowser.ts: a pinned release (sha256) or a local engine. */
const lock = JSON.parse(readFileSync(resolve('pob-calc.lock.json'), 'utf8')) as { sha256: string | null; pinCommit: string }
const engineShipped = lock.sha256 !== null || process.env.NEXT_PUBLIC_POB_CALC_LOCAL === '1'
/** Same condition as engineMatchesData in src/lib/pobEngineBrowser.ts: the engine runs the data's PoB2 commit. */
const data = JSON.parse(readFileSync(resolve('../../packages/data/generated/version.json'), 'utf8')) as { pobCommit: string }
const engineMatchesData = lock.pinCommit === data.pobCommit

/**
 * The browser PoB engine (src/lib/pobEngineBrowser.ts): PoB2 in WebAssembly calculates every skill group of a pasted
 * code on this device, and the Damage tab adds them as "PoB calc". Desktop only: ~500 MB of wasm per page.
 *
 * Needs the engine files in out/pob-calc/ (scripts/fetch-pob-calc.mjs, from the release pinned in pob-calc.lock.json,
 * or POB_CALC_LOCAL + NEXT_PUBLIC_POB_CALC_LOCAL=1). A build without a pinned release ships none, and this spec says so
 * as a skip instead of failing on a file that was never meant to be there.
 */
test.use({ pobEngine: true })

test('the engine stays off, and says why, while it runs another PoB2 release than the data', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only (memory)')
  test.skip(engineMatchesData, 'the engine runs the data’s PoB2 commit: the next test covers it')
  await page.goto('character/')
  await page.getByLabel('Path of Building 2 code').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse PoB2 code' }).click()
  await openTab(page, 'damage')
  const status = page.locator('#panel-damage [role="status"]').filter({ hasText: 'Path of Building' })
  await expect(status).toContainText('engine and site data use the same release', { timeout: 30_000 })
  await expect(status).toContainText('labeled estimates')
  await expect(page.locator('#panel-damage')).not.toContainText('others calculated by PoB')
})

test('a pasted code gets every skill group from PoB in the browser', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only (memory)')
  // Without engine files the page never starts the engine, so there is no status line to wait for.
  test.skip(!engineShipped, 'this build ships no browser engine (no release pinned in pob-calc.lock.json)')
  // Batch 2 of docs/plans/pob-1-0-upgrade.md re-pins the engine to the data's PoB2; until then the test above runs.
  test.skip(!engineMatchesData, 'the engine runs another PoB2 commit than the data: it stays off (test above)')
  test.setTimeout(150_000)
  await page.goto('character/')

  await page.getByLabel('Path of Building 2 code').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse PoB2 code' }).click()
  await openTab(page, 'damage')

  const status = page.locator('#panel-damage [role="status"]').filter({ hasText: 'Path of Building' })
  await expect(status).toBeVisible({ timeout: 30_000 })
  await expect(status).toContainText(/calculated \d+ more skills? from your code/, { timeout: 120_000 })
  // The reference code is reproduced by PoB 0.23.1 exactly (disco-pob-calc parity): every stat the code carries.
  const text = (await status.textContent()) ?? ''
  const m = /reproduces (\d+) of the code’s (\d+) stats/.exec(text)
  expect(m, text).not.toBeNull()
  expect(Number(m![1])).toBe(Number(m![2]))
  await expect(page.locator('#panel-damage')).toContainText('others calculated by PoB')
  // A group the code carries no figure for, at PoB's own number (groups.oracle.json, LuaJIT: TotalDPS 129,453.38).
  await expect(page.locator('#panel-damage').locator('.drow').filter({ hasText: 'Hollow Resonance' })).toContainText('129,453 if used continuously')
  // Each skill is listed once: with PoB's numbers on the card, the "≈ est." list steps aside.
  await expect(page.locator('#panel-damage [data-skill-row]')).toHaveCount(0)
  await expect(page.locator('#panel-damage')).not.toContainText('≈ est. mix')
  // C1 / IMG-2: PoB's split for the primary skill draws as the engraved trough, its segments coloured by type. (The code
  // carries no split; damage-split.spec sees the bar from a poe.ninja split on both projects.)
  const split = page.locator('[data-primary-split] .etrough')
  await expect(split).toBeAttached()
  await expect(page.locator('[data-primary-skill]')).toContainText('Split from PoB calc.')
  expect(await split.locator('.efill[data-dmg]:not([data-dmg="accent"])').count()).toBeGreaterThan(0)
})
