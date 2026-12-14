import { deflateSync, inflateSync } from 'node:zlib'
import { mainCode } from './main-payload'
import { expect, test } from './fixtures'

// F7: a code whose declared tree is newer than the data shows the plain newer-line card, driven by core's capabilities.
// Synthetic: the reference code with its tree version rewritten to 1_1, one line past the shipped 1_0 data.
const b64 = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
const newerCode = b64(
  deflateSync(
    inflateSync(Buffer.from(mainCode.replace(/-/g, '+').replace(/_/g, '/'), 'base64'))
      .toString()
      .replace(/treeVersion="0_5"/g, 'treeVersion="1_1"'),
  ),
)

test('a code on a newer tree shows the plain newer-line card, with nothing marked as still working', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('Path of Building 2 code').fill(newerCode)
  await page.getByRole('button', { name: 'Analyse PoB2 code' }).click()
  const card = page.getByTestId('one-zero-notice')
  await expect(card).toBeVisible()
  await expect(card).toContainText('1.1 character')
  await expect(card).toContainText('still from 1.0')
  await expect(card).toContainText('Not yet:')
  await expect(card).toContainText('passive tree')
  await expect(card).not.toContainText('Still works:')
  await card.getByRole('button', { name: /tell me when/i }).click()
  await expect(card.getByRole('button', { pressed: true })).toBeVisible()
})

test('a code on an older tree (the 0.5 reference code) shows no newer-line card', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('Path of Building 2 code').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse PoB2 code' }).click()
  await expect(page.getByRole('tab').first()).toBeVisible()
  await expect(page.getByTestId('one-zero-notice')).toHaveCount(0)
})
