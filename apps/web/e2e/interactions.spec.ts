import { mainCode } from './main-payload'
import { URL_TAB_SHOWN, atlasSteps, expect, test } from './fixtures'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

test('an Atlas "Map" button focuses that node on the tree', async ({ page }) => {
  await page.goto('atlas/')
  // The button is in the static HTML, so a click can land before React attaches its handler and do nothing. The
  // tree canvas renders only after a client fetch that starts once the page has hydrated: wait for it first.
  await expect(page.locator('[aria-label^="Atlas passive tree:"]')).toBeAttached()
  // On phones the list is the page, and the button opens the full-screen map on that node.
  await page.getByRole('button', { name: 'Show Edict\'s Aftermath on the Atlas tree' }).click()
  await expect(page.getByText('Showing Edict\'s Aftermath')).toBeVisible()
})

test('ticking an Atlas node moves the allocation bar and the command bar to the next step', async ({ page }) => {
  await page.goto('atlas/')
  await expect(page.locator('[aria-label^="Atlas passive tree:"]')).toBeAttached()
  const steps = atlasSteps(page)
  await expect(steps).toContainText('1 of 14')
  const allocation = page.getByRole('checkbox', { name: "Allocated Edict's Aftermath" })
  await allocation.click()
  await expect(allocation).toBeChecked()
  await expect(page.getByRole('tab', { name: /Path 1\/14/ })).toBeVisible()
  await expect(steps).toContainText('2 of 14')
})

test('Help me choose marks suggested farms once every answer is given', async ({ page }) => {
  test.skip(!FARM_PUBLIC, 'Farm is on hold (src/lib/farmAvailability.ts); this runs again when it returns')
  await page.goto('dashboard/')
  await page.getByRole('button', { name: 'Help me choose' }).click()
  const selects = page.locator('#farm-help select')
  await expect(selects).toHaveCount(3)
  for (let i = 0; i < 3; i++) {
    await selects.nth(i).selectOption({ index: 1 })
  }
  await expect(page.getByText('Suggested', { exact: true }).first()).toBeVisible()
})

test('dashboard sort and row expansion work', async ({ page }) => {
  test.skip(!FARM_PUBLIC, 'Farm is on hold (src/lib/farmAvailability.ts); this runs again when it returns')
  await page.goto('dashboard/')
  await page.getByRole('button', { name: 'Cheapest' }).click()
  await expect(page.getByRole('button', { name: 'Cheapest' })).toHaveAttribute('aria-pressed', 'true')
  const first = page.locator('#strategies details, [role=tabpanel] details').first()
  await first.locator('summary').click()
  await expect(first).toHaveAttribute('open', '')
})

test('"Hide completed" hides a ticked step, and reset clears progress', async ({ page }) => {
  await page.goto('checklist/')
  const step = page.getByText('Open your first map from the Ziggurat Refuge', { exact: true }).last()
  await page.getByRole('button', { name: /Mark done/ }).click()
  const hideCompleted = page.getByRole('checkbox', { name: 'Hide completed' })
  await hideCompleted.click()
  await expect(hideCompleted).toBeChecked()
  await expect(step).toBeHidden()

  await page.getByRole('button', { name: 'Reset all progress' }).click()
  const confirm = page.getByRole('dialog', { name: /Reset all progress/ })
  await expect(confirm).toContainText('1 completed step')
  await expect(confirm).toContainText('Campaign ticks')
  await expect(confirm).toContainText('saved character history')
  await confirm.getByRole('button', { name: 'Reset progress' }).click()
  await expect(page.getByText('Step 1 of 21 · 0 done')).toBeVisible()
})

test('"Back up first" closes the reset dialog and goes to the backup box', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'Reset all progress' }).click()
  const confirm = page.getByRole('dialog', { name: /Reset all progress/ })
  await confirm.getByRole('link', { name: 'Back up first' }).click()
  await expect(page).toHaveURL(/\/checklist\/#backup$/)
  await expect(confirm).toBeHidden()
  await expect(page.getByRole('button', { name: 'Export file' })).toBeInViewport()
})

test('a Path of Building code gets the full analysis, with what a code lacks named', async ({ page }) => {
  const code = mainCode
  await page.goto('character/')
  // Paste is the default (and, F10, the only) method while poe.ninja blocks URL imports (NP1-1).
  if (URL_TAB_SHOWN) await expect(page.getByRole('tab', { name: 'Paste data' })).toHaveAttribute('aria-selected', 'true')
  await page.getByLabel('PoB code, build link or character JSON').fill(code)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  // NP1-6: the same build card, grade and Top 3 as a poe.ninja import, labelled with its source.
  // B1: the verdict plate leads with one sentence from core's verdict(), the class and level under it.
  await expect(page.locator('#verdict-title')).toHaveText(/^[A-Z].+\.$/, { timeout: 30_000 })
  await expect(page.locator('.vp-who')).toContainText('Martial Artist · Level')
  await expect(page.locator('.bc-source')).toContainText('From a Path of Building code')
  await expect(page.locator('[data-next-steps]:not([data-pending]) li').first()).toBeVisible({ timeout: 30_000 })
  // One quiet line by default; the list is behind Pro detail.
  await expect(page.getByTestId('couldnt-check')).toContainText('What we couldn’t check')
  await expect(page.getByTestId('couldnt-check').locator('li')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all' }).first().click()
  await page.getByRole('button', { name: 'Basic / Pro' }).first().click()
  const gaps = page.getByTestId('couldnt-check')
  await expect(gaps).toContainText('Per-skill damage')
  // Items are read from the code; what no mod id could be proven for is named, never hidden.
  await expect(gaps).toContainText('mod lines could not be matched to exactly one mod')
  await expect(gaps).not.toContainText('not read yet')
  await expect(gaps).toContainText('Stat attribution')
  // Next's route announcer is also role=alert, so check for the app's own error text.
  await expect(page.getByText(/Could not analyse|neither valid JSON|isn’t a Path of Building code/)).toHaveCount(0)
})

test('a search string copies exactly as written, quotes included', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('atlas/')
  await page.locator('#atlas-regex > summary').click()
  await page.getByRole('button', { name: 'Copy Soft bricks, group 1 (hard avoid)' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible()
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  expect(clip).toBe('"Hiveseeding|Lost Architect|Uncommon Alliances"')
})

test('the soft-brick list is grouped and warns that the tree cannot be respecced', async ({ page }) => {
  await page.goto('atlas/#trap-reactive-hive-breach')
  await expect(page.getByText('Do not allocate.')).toBeVisible()
  await expect(page.getByText('Group 1 · hard avoid')).toBeVisible()
  await expect(page.locator('#trap-reactive-hive-breach')).toBeVisible()
})

test('the checklist carries the change tables, Trial of Chaos and essence panels', async ({ page }) => {
  await page.goto('checklist/')
  for (const id of ['#patch-1-0-changes', '#patch-0-5-5-changes', '#trial-of-chaos', '#essence-crafting']) {
    await page.locator(`${id} > summary`).click()
  }
  await expect(page.locator('#delta-1-0-failable-maps')).toContainText('Derelict Mansion')
  // Batch 7 hid the 0.5.5 Fortress-unlock row (its 'Arbiter of Divinity ×5' line).
  await expect(page.locator('#delta-fortress-unlock')).toHaveCount(0)
  await expect(page.getByText('Wager of the Future').first()).toBeVisible()
  await expect(page.getByText('Omen of Sinistral Crystallisation').first()).toBeVisible()
  await expect(page.locator('#delta-rakiata')).toHaveCount(0)
  await expect(page.getByText('Pick your track: fast-track to T15, or park at T11')).toHaveCount(0)
})

test('new panels cause no horizontal overflow', async ({ page }) => {
  for (const path of ['atlas/', 'checklist/']) {
    await page.goto(path)
    for (const id of ['#atlas-regex', '#patch-1-0-changes', '#patch-0-5-5-changes', '#trial-of-chaos', '#essence-crafting']) {
      const el = page.locator(`${id} > summary`)
      if (await el.count()) await el.click()
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
