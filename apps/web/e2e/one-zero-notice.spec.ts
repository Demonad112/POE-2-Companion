import { deflateSync, inflateSync } from 'node:zlib'
import { mainCode } from './main-payload'
import { expect, test } from './fixtures'

// F7: a code whose declared tree is newer than the data shows the plain 1.0 card, driven by core's capabilities.
// Synthetic: the reference code with its tree version rewritten to 1_0 (no real 1.0 code exists yet).
const b64 = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
const oneZeroCode = b64(
  deflateSync(
    inflateSync(Buffer.from(mainCode.replace(/-/g, '+').replace(/_/g, '/'), 'base64'))
      .toString()
      .replace(/treeVersion="0_5"/g, 'treeVersion="1_0"'),
  ),
)

test('a code on a newer tree shows the plain 1.0 card, with nothing marked as still working', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('Path of Building 2 code').fill(oneZeroCode)
  await page.getByRole('button', { name: 'Analyse PoB2 code' }).click()
  const card = page.getByTestId('one-zero-notice')
  await expect(card).toBeVisible()
  await expect(card).toContainText('1.0 character')
  await expect(card).toContainText('Not yet:')
  await expect(card).toContainText('passive tree')
  await expect(card).not.toContainText('Still works:')
  await card.getByRole('button', { name: /tell me when/i }).click()
  await expect(card.getByRole('button', { pressed: true })).toBeVisible()
})

test('a code on the shipped tree shows no 1.0 card', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('Path of Building 2 code').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse PoB2 code' }).click()
  await expect(page.getByRole('tab').first()).toBeVisible()
  await expect(page.getByTestId('one-zero-notice')).toHaveCount(0)
})
