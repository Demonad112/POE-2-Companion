import { mainCode } from './main-payload'
import { expect, openTab, test } from './fixtures'

/**
 * Batch 2.4: each axis graded on its own, with beginner copy by default. On the reference code:
 * Defence A (84%), three defence tips, the gear grade with each slot's grade or reason, at most five swaps, and
 * each resistance's over-cap shared across items on the Sheet.
 */

test('the reference code shows the defence, gear and over-cap review', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('PoB code, build link or character JSON').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()

  // Overview: three grade cards, each graded on its own (no overall letter, B2). Gear is graded on load, not "—".
  await expect(page.locator('[data-seal="defence"] [data-seal-letter]')).toHaveText('A', { timeout: 30_000 })
  await expect(page.locator('[data-seal="gear"] [data-seal-letter]')).toHaveText(/^[SABCD]$/, { timeout: 30_000 })
  await expect(page.locator('[data-seal="damage"] [data-seal-letter]')).toHaveText('B')
  await expect(page.locator('[data-seal="defence"]')).toContainText('84% of the rubric')
  await expect(page.locator('[data-seal="damage"]')).toContainText('A rare dies in 0.50 s')
  // B4: "Why these grades" shows the working, from core: the defence score against the rubric and what a damage grade
  // means (time to kill a base rare from the code's own TotalDPS, 186,706 here). Holding up / Gaps are callouts.
  const why = page.locator('#assessment')
  await expect(why.locator('[data-defence-score]')).toContainText('84%')
  await expect(why.locator('[data-defence-score]')).toContainText('A from 70%')
  await expect(page.locator('[data-holding-up] li').first()).toBeVisible()
  await expect(page.locator('[data-gaps] li').first()).toBeVisible()
  await expect(why.locator('[data-damage-bands]')).toContainText('S at 0.2 s or less, A at 0.4 s or less, B at 0.8 s or less, C at 1.6 s or less, D slower than 1.6 s')
  await expect(why).not.toContainText('project judgement')

  // Batch 3.5: the plain-words summary and at most three next steps. C3: the first step is the verdict's own axis, so the
  // headline and step 1 never name two different firsts; on a defence verdict that is the top defence tip.
  await expect(page.locator('#verdict-title')).toHaveText(/\.$/)
  const steps = page.locator('[data-next-steps]:not([data-pending]) li[data-step-area]')
  await expect(steps.first()).toBeVisible({ timeout: 30_000 })
  expect(await steps.count()).toBeLessThanOrEqual(3)
  const axis = await page.getByTestId('verdict').getAttribute('data-axis')
  if (axis === 'defence') await expect(steps.first().locator('p')).toHaveText('Survive bigger physical hits: your largest is 5,182. Add life, energy shield or armour.')
  else await expect(steps.first()).toHaveAttribute('data-step-area', axis ?? '')

  await openTab(page, 'defences')
  const tips = page.locator('[data-defence-tip]')
  await expect(tips).toHaveCount(3)
  await expect(tips.first()).toHaveText('Survive bigger physical hits: your largest is 5,182. Add life, energy shield or armour.')

  await openTab(page, 'damage')
  const main = page.locator('[data-skill-row][data-main]')
  await expect(main).toBeVisible({ timeout: 30_000 })
  await expect(main.locator('[data-provenance="pob-export"]')).toHaveText('186,706')
  // The 0.5 code against the 1.0 skill and tree data: the mini-calc misses the code's own DPS by more than calibration
  // allows, so the per-skill estimates are hidden rather than shown wrong (they return with the 1.0 reference code).
  await expect(page.locator('[data-estimates]')).toHaveAttribute('data-estimates', 'hidden')

  await openTab(page, 'gear')
  await expect(page.locator('[data-gear-review="ready"]')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-gear-review="ready"] [data-seal-letter]').first()).toHaveText('B')
  await expect(page.locator('[data-slot-grade="Gloves"]')).toContainText('not graded')
  await expect(page.locator('[data-slot-grade="Helmet"]')).toContainText('A · 79')
  const swaps = page.locator('[data-swap]')
  expect(await swaps.count()).toBeGreaterThan(0)
  expect(await swaps.count()).toBeLessThanOrEqual(5)
  await expect(page.locator('[data-swap="Boots"]')).toContainText('of Flexure')

  await openTab(page, 'sheet')
  await expect(page.locator('[data-over-cap="cold"]')).toHaveText('Cold is 59% over the cap: Boots 36%, Ring 2 23%.')
})

test('the Overview bars grow once, and stand still under reduced motion (v2)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('character/')
  await page.getByLabel('PoB code, build link or character JSON').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await expect(page.locator('[data-seal="defence"] [data-seal-letter]')).toHaveText('A', { timeout: 30_000 })
  const fill = page.getByTestId('resistances').locator('.meter-fill').first()
  await expect(fill).toBeVisible()
  expect(await fill.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  expect(await fill.evaluate((el) => getComputedStyle(el).animationName)).toBe('v2-grow')
  expect(await fill.evaluate((el) => getComputedStyle(el).animationIterationCount)).toBe('1')
})
