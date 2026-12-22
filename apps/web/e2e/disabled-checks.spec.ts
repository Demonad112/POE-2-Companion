import { deflateSync, inflateSync } from 'node:zlib'
import { mainCode } from './main-payload'
import { expect, test } from './fixtures'

// F7 / web audit C3: what is off for a character, from core's disabledChecks, under the banner on every tab.
// Synthetic: the reference code with its tree version rewritten to 1_1, one line past the shipped 1_0 data.
const b64 = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
const newerCode = b64(
  deflateSync(
    inflateSync(Buffer.from(mainCode.replace(/-/g, '+').replace(/_/g, '/'), 'base64'))
      .toString()
      .replace(/treeVersion="0_5"/g, 'treeVersion="1_1"'),
  ),
)

test('a code on a newer tree lists every unconfirmed check as off, with the newer-line reason (C3)', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('PoB code, build link or character JSON').fill(newerCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  const status = page.getByTestId('character-status')
  await expect(status.getByTestId('engine-line')).toContainText(/^(Calculator: Path of Building \S+|Calculator off) · Passive tree \S+$/)
  const list = status.getByTestId('disabled-checks')
  await expect(list).toContainText('Not checked:')
  await expect(list).toContainText('passive tree')
  await list.locator('summary').click()
  const line = list.locator('[data-group="newer-line"]')
  await expect(line).toContainText('resistances')
  await expect(line).toContainText('on 1.1 and the game data is 1.0')
})

test('the 0.5 reference code lists the tree checks as off and calls its tree older, never newer (C3/C4)', async ({ page }) => {
  await page.goto('character/')
  await page.getByLabel('PoB code, build link or character JSON').fill(mainCode)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await expect(page.getByRole('tab').first()).toBeVisible()
  const list = page.getByTestId('disabled-checks')
  await expect(list.locator('[data-group="newer-line"]')).toHaveCount(0)
  await list.locator('summary').click()
  const tree = list.locator('[data-group="tree"]')
  await expect(tree).toContainText('passive tree, keystones')
  await expect(tree).toContainText('older passive tree (PassiveTree-0.5)')
  await expect(tree).not.toContainText('newer')
})
