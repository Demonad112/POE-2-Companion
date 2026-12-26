import { expect, test } from './fixtures'

// Batch 4: Home downloads only itself. Links prefetched every page they named, about 280 kB on a phone.
test('Home does not fetch other pages before a link is used', async ({ page }) => {
  const early: string[] = []
  page.on('request', (r) => {
    const { pathname } = new URL(r.url())
    if (/__next\.[^/]*\.txt$/.test(pathname) || /\/(atlas|builds|campaign|character|checklist|dashboard|methodology|reliquary|start|trade|whats-new)\/$/.test(pathname)) early.push(pathname)
  })
  await page.goto('', { waitUntil: 'networkidle' })
  // Links prefetch when they scroll into view, so walk past the Home cards and the footer.
  await page.locator('footer').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1500)
  await page.waitForLoadState('networkidle')
  expect(early).toEqual([])
})
