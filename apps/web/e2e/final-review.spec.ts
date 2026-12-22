import { expect, test } from './fixtures'

/** Batch 5, the final phone review: the faults that only show in a browser, at a 390 x 844 phone. */
test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout')
  await page.setViewportSize({ width: 390, height: 844 })
})

// Android's Back gesture asks the page's CloseWatcher to close; the test makes the same request.
for (const [name, open, sheet] of [
  ['More', 'More', '#more-sheet'],
  ['gear', 'Menu', '#changelog-panel'],
] as const) {
  test(`Back closes the ${name} menu and stays on the page`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { CloseWatcher: new () => { requestClose(): void }; watchers: { requestClose(): void }[] }
      const Native = w.CloseWatcher
      w.watchers = []
      w.CloseWatcher = class extends Native {
        constructor() {
          super()
          w.watchers.push(this)
        }
      }
    })
    await page.goto('checklist/')
    await page.getByRole('button', { name: open, exact: true }).click()
    await expect(page.locator(sheet)).toBeVisible()
    await page.evaluate(() => (window as unknown as { watchers: { requestClose(): void }[] }).watchers.at(-1)!.requestClose())
    await expect(page.locator(sheet)).toHaveCount(0)
    await expect(page).toHaveURL(/checklist\/$/)
  })
}

test('the three config choices are all readable', async ({ page }) => {
  await page.goto('character/')
  const choices = page.getByRole('group', { name: 'Config the numbers use' }).getByRole('button')
  await expect(choices).toHaveCount(3)
  for (const choice of await choices.all()) {
    const box = (await choice.boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    expect(await choice.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
  }
})

test('the Home motto stays on one line', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('')
    expect((await page.locator('.hero-motto').boundingBox())!.height).toBeLessThan(32)
  }
})

test('the logo and the campaign build link take a 44 px tap', async ({ page }) => {
  await page.goto('campaign/')
  const logo = (await page.locator('.topnav-brand').boundingBox())!
  expect(Math.min(logo.width, logo.height)).toBeGreaterThanOrEqual(44)
  expect((await page.getByRole('link', { name: 'Pick a starter build' }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
})

test('Checklist: the third phase is clear of the Hide completed toggle', async ({ page }) => {
  await page.goto('checklist/')
  const rail = (await page.getByRole('navigation', { name: 'Checklist phases' }).boundingBox())!
  const toggle = (await page.getByRole('checkbox', { name: 'Hide completed' }).boundingBox())!
  expect(toggle.y).toBeGreaterThanOrEqual(rail.y + rail.height - 1)
})

test('Trade: the link card gets out of the way of an open list', async ({ page }) => {
  await page.goto('trade/')
  const card = page.locator('.trade-link')
  await expect(card).toHaveCSS('position', 'sticky')
  await expect(card).not.toContainText('Link length')
  await page.getByRole('textbox', { name: 'Mods' }).fill('life')
  await expect(page.getByRole('list', { name: 'Matching mods' })).toBeVisible()
  await expect(card).toHaveCSS('position', 'static')
})

test('How it works: the status notes have the full width', async ({ page }) => {
  await page.goto('methodology/')
  const note = page.locator('#data-contract dl dd').first()
  expect((await note.boundingBox())!.width).toBeGreaterThan(200)
})

test('the offline page shows no empty list when opened directly', async ({ page }) => {
  await page.goto('offline/')
  await expect(page.getByRole('heading', { name: "You're offline" })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Saved on this device' })).toBeHidden()
})

test('Checklist: the stuck phase rail leaves no strip of page above it', async ({ page }) => {
  await page.goto('checklist/')
  await page.locator('#phase-juiced-farming').scrollIntoViewIfNeeded()
  const rail = page.getByRole('navigation', { name: 'Checklist phases' })
  await expect.poll(async () => Math.round((await rail.boundingBox())!.y)).toBe(0)
})

test('Trade: a common mod that starts with a plus gets no second one', async ({ page }) => {
  await page.goto('trade/')
  const chips = page.getByRole('list', { name: 'Common mods' }).getByRole('button')
  await expect(chips.first()).toBeVisible()
  expect((await chips.allTextContents()).filter((t) => t.startsWith('+ +'))).toEqual([])
})
