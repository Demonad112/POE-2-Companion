import { expect, test } from './fixtures'

// UI batch (phone audit items 9-17 and the desktop pass): the layout points that only a real browser can check.

test.describe('on a 390 px phone', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout')
    await page.setViewportSize({ width: 390, height: 844 })
  })

  test('the header names the site, clear of the docked companion', async ({ page }) => {
    await page.goto('builds/')
    const word = page.locator('.topnav-brand .wordmark')
    await expect(word).toBeVisible()
    await expect(word).toContainText('Endgame')
    const figure = page.locator('.wraith-launcher')
    await expect(figure).toBeVisible({ timeout: 15_000 })
    const a = (await word.boundingBox())!
    const b = (await figure.boundingBox())!
    expect(a.x + a.width).toBeLessThanOrEqual(b.x)
  })

  test('page headers drop the data line', async ({ page }) => {
    // The line is a <p>; the eyebrow above the title is a <div> with the same class. Atlas has no line at all since
    // CL11, so check Character, whose line names its source.
    await page.goto('character/')
    const line = page.locator('header.page-title p.label-metric')
    await expect(line).toHaveCount(1)
    await expect(line).toBeHidden()
  })

  test('the essence table stacks instead of scrolling sideways', async ({ page }) => {
    await page.goto('checklist/#essence-crafting')
    const table = page.locator('#essence-crafting table')
    await expect(table).toBeVisible()
    expect(await table.evaluate((e) => e.parentElement!.scrollWidth - e.parentElement!.clientWidth)).toBeLessThanOrEqual(1)
  })
})

test('on a wide screen every checklist phase is in view', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop layout')
  await page.goto('checklist/')
  const rail = page.locator('.phase-rail-scroll')
  await expect(rail).toBeVisible()
  expect(await rail.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
})
