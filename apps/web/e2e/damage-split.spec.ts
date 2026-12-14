import { splitPayloadJson } from './main-payload'
import { PROFILE_URL, expect, openTab, test } from './fixtures'

/**
 * C1: the primary skill's tall split bar on both projects (390 px phone and desktop), from a poe.ninja character that
 * carries a split (Storm Wave: physical 7.3%, lightning 56.5%, cold 30%, fire 6.2%). The engine e2e sees the bar on
 * desktop only; this needs no engine run.
 *
 * The two small segments (physical, fire) keep their percentage over them where it fits whole, as the design draws
 * it; on a phone they are too narrow, so the figure is hidden there and the note under the bar carries it.
 */

const importUrl = `character/?import=${encodeURIComponent(PROFILE_URL)}`

test('the primary skill draws its split bar, labelled within each segment, at every width', async ({ page }, info) => {
  const body = splitPayloadJson()
  await page.route('**/api/character**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body }))
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(importUrl)
  await expect(page.locator('[data-verdict-plate] .vp-who', { hasText: 'Main' }).first()).toBeVisible({ timeout: 30_000 })
  await openTab(page, 'damage')

  const split = page.locator('[data-primary-split]')
  await expect(split.locator('.etrough.dm-tall')).toBeVisible({ timeout: 15_000 })
  await expect(split.locator('.etrough [data-dmg]')).toHaveCount(4)
  await expect(split.getByRole('img')).toHaveAttribute('aria-label', 'Damage split: Physical 7.3%, Fire 6.2%, Cold 30%, Lightning 56.5%')
  await expect(split).toContainText('Physical 7.3% and fire 6.2%.')
  await expect(page.locator('[data-primary-skill]')).toContainText('Mostly lightning, with a heavy cold share.')

  // Every figure shown over the bar fits inside its own segment; none is clipped or spills into its neighbour.
  const segs = split.locator('.dm-seg')
  await expect(segs).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    const seg = segs.nth(i)
    const label = seg.locator('.dm-seg-pct')
    if (!(await label.isVisible())) continue
    const s = (await seg.boundingBox())!
    const l = (await label.boundingBox())!
    expect(l.x).toBeGreaterThanOrEqual(s.x - 0.5)
    expect(l.x + l.width).toBeLessThanOrEqual(s.x + s.width + 0.5)
  }
  const physical = split.locator('[data-seg="physical"] .dm-seg-pct')
  if (info.project.name === 'desktop') await expect(physical).toHaveText('7.3%')
  else await expect(physical).toBeHidden()

  const width = page.viewportSize()!.width
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
})
