import { expect, test } from '@playwright/test'

// U11a: phase rail, gloss-once-per-step, completed steps.

for (const width of [280, 320, 390]) {
  test(`the phase rail stays one row and does not widen the page at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('checklist/')
    const rail = page.locator('.phase-rail-scroll')
    await expect(rail).toBeVisible()
    const chips = page.locator('[data-phase-chip]')
    expect(await chips.count()).toBeGreaterThan(3)
    // One row: every chip shares the first chip's top edge.
    const tops = await chips.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    // Each chip carries n/total and a gauge.
    await expect(chips.first().locator('.gauge-seg').first()).toBeAttached()
    await expect(chips.first()).toContainText(/\d+\/\d+/)
  })
}

test('a glossary term is underlined once per step', async ({ page }) => {
  await page.goto('checklist/')
  await page.locator('details[id^="step-"]').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
  const dupes = await page.evaluate(() => {
    const out: string[] = []
    for (const step of document.querySelectorAll('details[id^="step-"]')) {
      const seen = new Set<string>()
      for (const t of step.querySelectorAll('.gloss-term')) {
        const key = (t.textContent ?? '').toLowerCase().replace(/s$/, '')
        if (seen.has(key)) out.push(`${step.id}: ${key}`)
        seen.add(key)
      }
    }
    return out
  })
  expect(dupes).toEqual([])
})

test('a completed step dims and keeps no tint', async ({ page }) => {
  await page.goto('checklist/')
  await page.getByRole('button', { name: /Mark done/ }).click()
  const done = page.locator('details[data-step-done]').first()
  await expect(done).toBeVisible()
  expect(await done.locator('summary').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(155, 149, 139)')
  await expect(done.locator('summary')).not.toHaveClass(/bg-/)
})

test('the Basic / Pro switch changes a step, and the Atlas points card on the Atlas page', async ({ page }) => {
  // CL13: the card moved off the Checklist, where step 2 says the same thing.
  await page.goto('checklist/')
  await expect(page.locator('[data-atlas-points]')).toHaveCount(0)
  const rules = page.locator('#step-atlas-rules')
  await rules.locator('summary').click()
  await expect(rules).not.toContainText('The core tree takes 75 points')
  await page.getByRole('button', { name: 'Basic / Pro' }).first().click()
  await expect(rules).toContainText('The core tree takes 75 points')
  await expect(page.getByRole('button', { name: 'Basic / Pro' }).first()).toHaveAttribute('aria-pressed', 'true')
  await page.goto('atlas/')
  const card = page.locator('[data-atlas-points]')
  await expect(card).toContainText('1.0.0b Hotfix 2')
  await expect(card).toContainText("GGG hasn't published the number")
  await page.getByRole('button', { name: 'Basic / Pro' }).first().click()
  await expect(card).toContainText('The core Atlas tree needs 75 points')
  await expect(card).not.toContainText('Hotfix 2')
})

test('nothing on the checklist frames the second Arbiter kill as finishing the Atlas', async ({ page }) => {
  await page.goto('checklist/')
  const body = page.locator('main')
  await expect(body).not.toContainText(/2 kills|Kill #2/)
  await expect(body).toContainText('Repeat the Arbiter of Divinity for more Atlas points')
})

test('the footer link lands on the backup box, which says what the file holds', async ({ page }) => {
  await page.goto('methodology/')
  await page.locator('footer').getByRole('link', { name: 'Back up progress' }).click()
  await expect(page).toHaveURL(/\/checklist\/#backup$/)
  const box = page.locator('#backup')
  await expect(box).toBeInViewport()
  await expect(box).toContainText('Campaign, Checklist and Atlas')
  await expect(box).toContainText('Saved characters are not in the file.')
})

test('the footer link brings the backup box back when the address already names it', async ({ page }) => {
  await page.goto('checklist/#backup')
  await page.locator('footer').getByRole('link', { name: 'Back up progress' }).click()
  await expect(page.locator('#backup')).toBeInViewport()
})
