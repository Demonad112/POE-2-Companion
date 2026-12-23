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
const currentReference = readFileSync(resolve('../../packages/core/test/reference/pob2-1-0/code.txt'), 'utf8').trim()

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
  await page.getByLabel('PoB code, build link or character JSON').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  // C2/C3: the reason sits in the disabled-checks list under the banner, naming both PoB2 versions.
  const list = page.getByTestId('disabled-checks')
  await list.locator('summary').click({ timeout: 30_000 })
  const engine = list.locator('[data-group="engine"]')
  await expect(engine).toContainText(/runs PoB2 \S+ and the site data is PoB2 \S+/)
  await expect(engine).toContainText('labeled estimates')
  await expect(page.getByTestId('engine-line')).toContainText(/^Calculator off · /)
  await openTab(page, 'damage')
  await expect(page.locator('#panel-damage')).not.toContainText('others calculated by PoB')
})

test('a pasted code gets every skill group from PoB in the browser', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only (memory)')
  // Without engine files the page never starts the engine, so there is no status line to wait for.
  test.skip(!engineShipped, 'this build ships no browser engine (no release pinned in pob-calc.lock.json)')
  // The engine is pinned to the data's PoB2 (docs/runbooks/pob-upgrade.md), so this runs; a data bump without
  // an engine re-pin skips it again and the test above runs instead.
  test.skip(!engineMatchesData, 'the engine runs another PoB2 commit than the data: it stays off (test above)')
  test.setTimeout(150_000)
  await page.goto('character/')

  await page.getByLabel('PoB code, build link or character JSON').fill(currentReference)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await openTab(page, 'damage')

  // C3: the engine's progress line sits in the notice under the banner on every tab.
  const status = page.getByTestId('engine-status')
  // Tap only while the notice is closed: it opens itself when the engine fails.
  await expect(async () => {
    if (!(await status.isVisible())) await page.getByTestId('character-status').locator('summary').click({ timeout: 2000 })
    await expect(status).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 30_000 })
  await expect(status).toContainText(/calculated \d+ more skills? from your code/, { timeout: 120_000 })
  // The browser engine must agree with the 1.0 reference export.
  const text = (await status.textContent()) ?? ''
  const m = /same value for (\d+) of the (\d+) stats saved/.exec(text)
  expect(m, text).not.toBeNull()
  expect(Number(m![1])).toBe(Number(m![2]))
  await expect(page.locator('#panel-damage')).toContainText('others calculated by PoB')
  // The export only carries damage for the selected trap. LuaJIT reports 26.08 DPS for Dagger Stab.
  const dagger = page.locator('#panel-damage [data-skill="Dagger Stab"]')
  await expect(dagger).toHaveCount(1)
  await expect(dagger.locator('.dm-row-value')).toHaveText('26')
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
