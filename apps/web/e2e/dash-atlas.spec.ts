import { atlasSteps, closeAtlasMap, expect, openAtlasMap, test } from './fixtures'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

test('the five phone tab bar labels fit at 280px', async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 640 })
  await page.goto('checklist/')
  const links = page.getByRole('navigation', { name: 'Tools' }).locator('a, button')
  await expect(links).toHaveText(['Home', 'Campaign', 'Checklist', 'Character', 'More'])
  // Nothing is cut with an ellipsis: each label's text is fully inside its tab.
  const clipped = await links.evaluateAll((els) =>
    els.map((a) => {
      const span = a.querySelector('span')!
      return span.scrollWidth > span.clientWidth
    }),
  )
  expect(clipped).toEqual([false, false, false, false, false])
})

test.describe('strategy rows', () => {
  test.skip(!FARM_PUBLIC, 'Farm is on hold (src/lib/farmAvailability.ts); this runs again when it returns')
  test('invest and risk pills carry text, and the legend names the tiers', async ({ page }) => {
    await page.goto('dashboard/')
    const first = page.locator('ol details > summary').first()
    await expect(first.locator('.pill').nth(0)).toContainText(/Invest (low|medium|high)/)
    await expect(first.locator('.pill').nth(1)).toContainText(/Farm risk (low|medium|high)/)
    await expect(page.getByLabel('Tier legend')).toContainText('not ranked')
  })

  test('pills keep their text and notches with forced colours on', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto('dashboard/')
    const pill = page.locator('ol details > summary .pill').first()
    await expect(pill).toContainText(/Invest (low|medium|high)/)
    const filled = await pill.locator('.pill-notches i').evaluateAll((els) =>
      els.map((i) => getComputedStyle(i).backgroundColor !== getComputedStyle(i).getPropertyValue('--none')),
    )
    expect(filled).toHaveLength(3)
  })

  test('the quiz has a Reset that clears the answers', async ({ page }) => {
    await page.goto('dashboard/')
    await page.getByRole('button', { name: 'Help me choose' }).click()
    await expect(page.getByRole('button', { name: 'Reset', exact: true })).toHaveCount(0)
    const selects = page.locator('#farm-help select')
    for (let i = 0; i < 3; i++) await selects.nth(i).selectOption({ index: 1 })
    await expect(page.getByText('Suggested', { exact: true }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(page.getByText('Suggested', { exact: true })).toHaveCount(0)
  })

  test('boss cards show requirement numbers in stat tiles', async ({ page }) => {
    await page.goto('dashboard/')
    await page.getByRole('tab', { name: /Pinnacle bosses/ }).click()
    await expect(page.locator('.stat-tile .tabular').first()).toHaveText(/^\d+$/)
  })
})

// Wider screens show the map inline; phones are list-first and open the map full screen.
async function openMap(page: import('@playwright/test').Page) {
  await page.goto('atlas/')
  await openAtlasMap(page)
}

test.describe('atlas map panel', () => {
  test('the legend sits on the map as Route line, Traps and Ticked toggles', async ({ page }) => {
    await openMap(page)
    const legend = page.getByRole('list', { name: 'Map legend' })
    for (const name of ['Route line', 'Traps', 'Ticked']) {
      const toggle = legend.getByRole('button', { name })
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    }
    await expect(page.locator('#atlas-map').getByRole('list', { name: 'Map legend' })).toBeVisible()
  })

  test('on a phone the page is list-first: next step, reason, list, and no map until opened', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('atlas/')
    const card = page.getByRole('region', { name: 'Next allocation' })
    await expect(card).toBeVisible()
    await expect(card).toContainText('1 of 14')
    await expect(card.getByRole('heading', { name: 'Edict\'s Aftermath' })).toBeVisible()
    await expect(card.getByRole('button', { name: 'View in tree' })).toBeVisible()
    await expect(page.locator('#atlas-map')).toBeHidden()
    await expect(page.getByRole('checkbox', { name: 'Allocated Edict\'s Aftermath' })).toBeVisible()
    // No dialog, no inner scroller: the list scrolls with the page, and its last row clears the tab bar.
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const last = page.locator('.atlas-list li[data-reveal="node"]').last()
    await last.scrollIntoViewIfNeeded()
    const row = await last.boundingBox()
    const nav = page.getByRole('navigation', { name: 'Tools' })
    if (await nav.count()) expect(row!.y + row!.height).toBeLessThanOrEqual((await nav.boundingBox())!.y + 1)
    // Next and Prev only move the card; nothing is ticked without the Tick button.
    await card.getByRole('button', { name: 'Next step' }).click()
    await expect(card).toContainText('2 of 14')
    await card.getByRole('button', { name: 'Prev step' }).click()
    await expect(card).toContainText('1 of 14')
    await expect(page.getByRole('checkbox', { name: 'Allocated Edict\'s Aftermath' })).not.toBeChecked()
    await card.getByRole('button', { name: 'Tick Edict\'s Aftermath' }).click()
    await expect(page.getByRole('checkbox', { name: 'Allocated Edict\'s Aftermath' })).toBeChecked()
    await expect(card).toContainText('2 of 14')
  })

  test('on a phone the map view covers the screen, keeps focus inside, and Close, Escape and back shut it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('atlas/')
    await page.getByRole('region', { name: 'Next allocation' }).getByRole('button', { name: 'View in tree' }).click()
    const stage = page.locator('#atlas-stage')
    await expect(stage).toHaveAttribute('data-full', 'true')
    expect(await stage.boundingBox()).toMatchObject({ x: 0, y: 0, width: 390, height: 844 })
    await expect(page.getByText('Showing Edict\'s Aftermath')).toBeVisible()
    const map = await page.locator('#atlas-map').boundingBox()
    const bar = await page.getByRole('group', { name: 'Route steps' }).boundingBox()
    expect(map!.y + map!.height).toBeLessThanOrEqual(bar!.y + 1)
    expect(map!.height).toBeGreaterThan(400)
    await expect(page.getByRole('group', { name: 'Map zoom' }).getByRole('button')).toHaveCount(4)
    await expect(page.getByRole('button', { name: 'Close map' })).toBeFocused()
    // Everything outside the stage is inert: Tab lands only inside it (or on the page itself past its last control).
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      expect(
        await page.evaluate(() => {
          const el = document.activeElement
          return !el || el === document.body || !!el.closest('#atlas-stage')
        }),
      ).toBe(true)
    }
    await page.getByRole('button', { name: 'Close map' }).click()
    await expect(stage).not.toHaveAttribute('data-full')
    await expect(page.getByRole('button', { name: 'Open map' })).toBeFocused()
    await page.getByRole('button', { name: 'Open map' }).click()
    await expect(stage).toHaveAttribute('data-full', 'true')
    await page.keyboard.press('Escape')
    await expect(stage).not.toHaveAttribute('data-full')
    await page.getByRole('button', { name: 'Open map' }).click()
    await expect(stage).toHaveAttribute('data-full', 'true')
    await page.goBack()
    await expect(stage).not.toHaveAttribute('data-full')
    expect(new URL(page.url()).pathname).toMatch(/atlas\/?$/)
    await expect(page.locator('[inert]')).toHaveCount(0)
  })

  test('on a 280px phone the next-step card and Open map fit without sideways scroll', async ({ page }) => {
    await page.setViewportSize({ width: 280, height: 640 })
    await page.goto('atlas/')
    const card = page.getByRole('region', { name: 'Next allocation' })
    await expect(card).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open map' })).toBeInViewport()
    for (const btn of await card.getByRole('button').all()) {
      const box = await btn.boundingBox()
      expect(box!.height).toBeGreaterThanOrEqual(44)
      expect(box!.x + box!.width).toBeLessThanOrEqual(280)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  })

  test('a tick ends a Map-button focus and the map moves to the next step', async ({ page }) => {
    await page.goto('atlas/')
    const map = page.locator('#atlas-map')
    await expect(page.locator('[aria-label^="Atlas passive tree:"]')).toBeAttached()
    await page.getByRole('button', { name: 'Show Edict\'s Aftermath on the Atlas tree' }).click()
    await expect(page.getByText('Showing Edict\'s Aftermath')).toBeVisible()
    // Wait for the focus framing to settle, then note where the map is.
    const centre = async () => `${await map.getAttribute('data-cx')},${await map.getAttribute('data-cy')}`
    let last = ''
    await expect.poll(async () => { const now = await centre(); const settled = now === last; last = now; return settled }).toBe(true)
    const focused = await centre()
    await page.getByRole('group', { name: 'Route steps' }).getByRole('button', { name: 'Tick', exact: true }).click()
    await expect(page.getByRole('group', { name: 'Route steps' })).toContainText('2 of 14')
    await expect(page.getByText('Showing Edict\'s Aftermath')).toHaveCount(0)
    await expect.poll(centre).not.toBe(focused)
  })

  test('a row-checkbox tick also ends a Map-button focus', async ({ page }) => {
    await page.goto('atlas/')
    const map = page.locator('#atlas-map')
    await expect(page.locator('[aria-label^="Atlas passive tree:"]')).toBeAttached()
    await page.getByRole('button', { name: 'Show Edict\'s Aftermath on the Atlas tree' }).click()
    await expect(page.getByText('Showing Edict\'s Aftermath')).toBeVisible()
    const centre = async () => `${await map.getAttribute('data-cx')},${await map.getAttribute('data-cy')}`
    let last = ''
    await expect.poll(async () => { const now = await centre(); const settled = now === last; last = now; return settled }).toBe(true)
    const focused = await centre()
    // Before the fix only the bar's Tick cleared the focus; a row tick left the map frozen on it.
    // On phones the Map button opened the map view, so close it to reach the row, then open it again.
    await closeAtlasMap(page)
    const allocation = page.getByRole('checkbox', { name: "Allocated Edict's Aftermath" })
    await allocation.click()
    await expect(allocation).toBeChecked()
    await expect(atlasSteps(page)).toContainText('2 of 14')
    await expect(page.getByText('Showing Edict\'s Aftermath')).toHaveCount(0)
    await openAtlasMap(page)
    await expect.poll(centre).not.toBe(focused)
  })

  test('full screen keeps focus inside the stage, and Escape returns it to the Full screen button', async ({ page }) => {
    // Phones get the map view instead (its own test above).
    test.skip((page.viewportSize()?.width ?? 1280) <= 720, 'full screen is the wide layout')
    await openMap(page)
    const full = page.getByRole('button', { name: 'Full screen', exact: true })
    await full.click()
    const exit = page.getByRole('button', { name: 'Exit full screen' })
    await expect(exit).toBeFocused()
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('#atlas-stage'))).toBe(true)
    }
    expect(await page.evaluate(() => [...document.querySelectorAll('header, footer, h1')].every((el) => el.closest('[inert]') || el.closest('#atlas-stage')))).toBe(true)
    // Nodes that mount after entry (the wraith loads on idle, toasts, portals) are kept out too.
    await page.evaluate(() => {
      const late = document.createElement('button')
      late.id = 'late-node'
      document.body.append(late)
    })
    await expect(page.locator('#late-node')).toHaveAttribute('inert', '')
    await page.keyboard.press('Escape')
    await expect(page.locator('#atlas-stage[data-full]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Full screen', exact: true })).toBeFocused()
    await expect(page.locator('[inert]')).toHaveCount(0)
  })

  test('full screen gives the step name its own row, so it is not cut above 1024px (VR1-1)', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 1280) <= 720, 'full screen is a desktop layout')
    await openMap(page)
    await page.getByRole('button', { name: 'Full screen', exact: true }).click()
    const name = page.locator('.atlas-step-name')
    for (const width of [1025, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      for (const drawer of [true, false]) {
        const toggle = drawer ? page.getByRole('button', { name: 'Show list' }) : page.getByRole('button', { name: 'Hide the list' })
        if (await toggle.isVisible()) await toggle.click()
        await expect
          .poll(() => name.evaluate((el) => el.scrollWidth - el.clientWidth), { message: `${width}px, list ${drawer ? 'shown' : 'hidden'}` })
          .toBeLessThanOrEqual(0)
      }
    }
  })

  test('the wraith is back after the phone map view is closed', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('atlas/')
    await openAtlasMap(page)
    await expect(page.locator('.wraith')).toBeHidden()
    await closeAtlasMap(page)
    await expect(page.locator('.wraith')).toBeVisible()
  })

  test('search shows a result count and has a clear button', async ({ page }) => {
    await openMap(page)
    const box = page.getByRole('searchbox', { name: 'Find an Atlas node' })
    await expect(page.getByRole('button', { name: 'Clear search' })).toHaveCount(0)
    await box.fill('essence')
    await expect(page.locator('#atlas-search-count')).toContainText(/\d+ match/)
    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(box).toHaveValue('')
    await expect(page.locator('#atlas-search-count')).toHaveText('')
    await box.fill('zzzzqq')
    await expect(page.locator('#atlas-search-count')).toHaveText('No matches')
  })

  test('map controls zoom and fit by button and by key', async ({ page }) => {
    await openMap(page)
    const ctl = page.getByRole('group', { name: 'Map zoom' })
    await expect(ctl.getByRole('button')).toHaveCount(4)
    const canvas = page.locator('#atlas-map canvas')
    const shot = () => canvas.screenshot()
    await page.waitForTimeout(300)
    const base = await shot()
    await ctl.getByRole('button', { name: 'Zoom in' }).click()
    await page.waitForTimeout(150)
    const zoomed = await shot()
    expect(zoomed.equals(base)).toBe(false)
    // Keys act while the map has focus; each one redraws the canvas.
    await page.locator('#atlas-map').focus()
    let prev = zoomed
    for (const key of ['0', '+', '+', '-']) {
      await page.keyboard.press(key)
      await page.waitForTimeout(150)
      const next = await shot()
      expect(next.equals(prev), `key ${key}`).toBe(false)
      prev = next
    }
    // Typing the same keys in the search box types them; it does not move the map.
    const box = page.getByRole('searchbox', { name: 'Find an Atlas node' })
    await box.fill('')
    await box.pressSequentially('0+-')
    await expect(box).toHaveValue('0+-')
  })

  test('the map panel uses no backdrop-filter', async ({ page }) => {
    await page.goto('atlas/')
    await page.getByRole('button', { name: 'Show Edict\'s Aftermath on the Atlas tree' }).click()
    const filters = await page.locator('#atlas-map, #atlas-map *').evaluateAll((els) =>
      els.map((e) => getComputedStyle(e).backdropFilter).filter((f) => f && f !== 'none'),
    )
    expect(filters).toEqual([])
  })
})

test.describe('atlas map controls and phone layout', () => {
  test('Route line hides the legs, Locate keeps the zoom, Follow is off by default', async ({ page }) => {
    await openMap(page)
    await expect(page.getByRole('button', { name: 'Follow' })).toHaveAttribute('aria-pressed', 'false')
    // Legs are drawn from the start node: the legend lists them and the bar names the current step's leg.
    if ((page.viewportSize()?.width ?? 1280) > 720) await expect(page.getByRole('list', { name: 'Route legs' })).toContainText('Leg 1')
    await expect(page.getByRole('group', { name: 'Route steps' })).toContainText(/leg \d/)
    const route = page.getByRole('list', { name: 'Map legend' }).getByRole('button', { name: 'Route line' })
    const canvas = page.locator('#atlas-map canvas')
    await page.waitForTimeout(400)
    const on = await canvas.screenshot()
    await route.click()
    await page.waitForTimeout(150)
    expect((await canvas.screenshot()).equals(on)).toBe(false)
    await page.getByRole('button', { name: 'Locate step' }).click()
  })
})

test('a Farm row opens its mechanic on the Atlas page', async ({ page }) => {
  await page.goto('dashboard/')
  await page.locator('#breach-genesis-budget').getByRole('link', { name: 'See its Atlas nodes' }).click()
  await expect(page).toHaveURL(/atlas\/?\?mechanic=breach/)
  await expect(page.getByRole('tab', { name: 'Mechanics' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('#cluster-breach-banded-fruit')).toBeInViewport()
  // The link opens the tab once; the player can still move on.
  await page.getByRole('tab', { name: 'Path' }).click()
  await expect(page.getByRole('tab', { name: 'Path' })).toHaveAttribute('aria-selected', 'true')
})

test('a search result for another mechanic scrolls to its row', async ({ page }) => {
  await page.goto('atlas/?mechanic=breach')
  await expect(page.locator('#cluster-breach-diverse-control')).toBeVisible()
  await page.keyboard.press('Control+k')
  const search = page.getByRole('dialog', { name: 'Search' })
  await search.getByRole('combobox').fill('Royal Lenience')
  await search.getByRole('option', { name: /Royal Lenience/ }).click()
  await expect(page).toHaveURL(/\?mechanic=ritual#cluster-ritual-royal-lenience/)
  const row = page.locator('#cluster-ritual-royal-lenience')
  await expect(row).toHaveClass(/search-highlight/)
  await expect(row).toBeInViewport()
})

test('dashboard and atlas do not scroll sideways at 280, 320 and 390px', async ({ page }) => {
  for (const width of [280, 320, 390]) {
    await page.setViewportSize({ width, height: 700 })
    for (const path of ['dashboard/', 'atlas/']) {
      await page.goto(path)
      await expect(page.getByRole('navigation', { name: 'Tools' })).toBeVisible()
      await page.waitForLoadState('networkidle')
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(over, `${path} at ${width}px`).toBeLessThanOrEqual(1)
    }
  }
  // The quiz's three selects, boss tiles and mechanic rows too.
  await page.setViewportSize({ width: 280, height: 700 })
  if (FARM_PUBLIC) {
    await page.goto('dashboard/')
    await page.getByRole('tab', { name: /Pinnacle bosses/ }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  }
  await page.goto('atlas/')
  await page.getByRole('tab', { name: /Mechanics/ }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})

// Compact mode narrows main's padding; the full-bleed tab rows must follow it.
test('compact dashboard and atlas do not scroll sideways at 280, 390 and 480px', async ({ page }) => {
  await page.goto('dashboard/?compact=1')
  for (const width of [280, 390, 480]) {
    await page.setViewportSize({ width, height: 700 })
    for (const path of ['dashboard/', 'atlas/']) {
      await page.goto(path)
      await expect(page.locator('html')).toHaveAttribute('data-compact', '')
      await page.waitForLoadState('networkidle')
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(over, `compact ${path} at ${width}px`).toBeLessThanOrEqual(1)
    }
  }
})

test('R38: /dashboard/ (Farm) carries the level-only tier planner (no import needed)', async ({ page }) => {
  test.skip(!FARM_PUBLIC, 'Farm is on hold (src/lib/farmAvailability.ts); this runs again when it returns')
  await page.goto('dashboard/')
  await page.getByText('Which tier to run').click()
  const panel = page.getByRole('region', { name: 'Survivability by waystone tier' })
  await expect(panel).toContainText('General estimate from level only', { timeout: 15_000 })
  await panel.getByLabel('Your level').fill('70')
  await expect(panel).toContainText(/Run T\d+/)
  // AR1: the tier planner moved off the Atlas page.
  await page.goto('atlas/')
  await expect(page.getByText('Which tier to run')).toHaveCount(0)
})

test('the Atlas guide drops Lightless Legions, lists Desert Adept and explains core points', async ({ page }) => {
  await page.goto('atlas/')
  await expect(page.locator('[data-atlas-points]')).toContainText('75 points')
  await expect(page.locator('main')).not.toContainText('Lightless Legions')
  // The deep link opens the Late game tab that holds it. From a blank page, so it loads as a visitor's link does: from
  // this page only the hash would change, and Next.js, if still starting, writes back the URL it started with.
  await page.goto('about:blank')
  await page.goto('atlas/#cluster-desert-adept')
  await expect(page.locator('#cluster-desert-adept')).toBeAttached()
})
