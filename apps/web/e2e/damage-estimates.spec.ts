import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'
import { mainCode, ownCode } from './main-payload'
import { expect, openTab, test } from './fixtures'

/**
 * V1 success criteria 3 and 4, on the Damage tab's per-skill list.
 * C4: under own/none config no estimate appears; only the main skill and the code's Full DPS rows are listed.
 * C3: past 25% the other skills hide behind the Full DPS steps, and "Show anyway" shows them labelled unreliable.
 */

/** Set a synthetic calibration target without changing the reference code's skills or tree. */
function codeWithTotalDps(code: string, totalDps: number): string {
  const xml = inflateSync(Buffer.from(code, 'base64url')).toString('utf8')
  const stat = /(<PlayerStat stat="TotalDPS" value=")[^"]+"/
  if (!stat.test(xml)) throw new Error('no TotalDPS PlayerStat in the reference code')
  const out = xml.replace(stat, (_, head: string) => `${head}${totalDps}"`)
  return deflateSync(Buffer.from(out, 'utf8')).toString('base64url')
}

/** The 0.5 reference code moved onto the shipped tree, dropping the ids it lacks: estimates need a matching tree (C2). */
function onShippedTree(code: string): string {
  const { nodes } = JSON.parse(readFileSync(resolve(__dirname, '../../../packages/data/generated/passive-tree.json'), 'utf8')) as { nodes: Record<string, unknown> }
  const xml = inflateSync(Buffer.from(code, 'base64url'))
    .toString('utf8')
    .replace(/treeVersion="[^"]*"/g, 'treeVersion="1_0"')
    .replace(/nodes="([\d,]*)"/gi, (_, ids: string) => `nodes="${ids.split(',').filter((id) => nodes[id]).join(',')}"`)
  return deflateSync(Buffer.from(xml, 'utf8')).toString('base64url')
}

async function pastePob(page: import('@playwright/test').Page, config: string, code: string) {
  await page.goto('character/')
  await page.getByRole('button', { name: config, exact: true }).click()
  await page.getByLabel('PoB code, build link or character JSON').fill(code)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await openTab(page, 'damage')
}

for (const config of ['My own config', 'No config'] as const) {
  test(`${config}: the Damage tab lists only exact rows, with no estimate`, async ({ page }) => {
    await pastePob(page, config, ownCode)
    const list = page.locator('[data-estimates="exact"]')
    await expect(list).toBeVisible({ timeout: 30_000 })
    await expect(list.locator('[data-provenance="estimate"]')).toHaveCount(0)
    await expect(list).not.toContainText('≈ est.')
    // pob2-own: Storm Wave (main) plus the skills ticked for Full DPS, each at the code's own number.
    await expect(list.locator('[data-skill-row][data-main]')).toContainText('372,908')
    await expect(list.locator('[data-skill-row="Staggering Palm"]')).toContainText('182,201')
    await expect(list.getByRole('button', { name: 'Show anyway' })).toHaveCount(0)
  })
}

test('poe.ninja config: the other skills carry calibrated estimates', async ({ page }) => {
  // The 1.0 data makes the legacy build's stored DPS land outside the 25% calibration window.
  // This synthetic target is the rounded mini-calc result on the pinned data.
  await pastePob(page, 'poe.ninja config', codeWithTotalDps(onShippedTree(mainCode), 98_678))
  const list = page.locator('[data-estimates="calibrated"]')
  await expect(list).toBeVisible({ timeout: 30_000 })
  await expect(list.locator('[data-provenance="estimate"]').first()).toBeVisible()
  // A1: a skill set up in two groups (Hollow Resonance in 4 and 17) is one row that says so.
  await expect(list.locator('[data-skill-row="Hollow Resonance"]')).toHaveCount(1)
  await expect(list.locator('[data-skill-row="Hollow Resonance"] [data-skill-groups]')).toHaveText('2 groups')
  // C1: an estimate says which modifiers it left out; the code's own figure says where it came from.
  await expect(list.locator('[data-left-out]').first()).toBeVisible()
  await expect(list.locator('[data-skill-row][data-main]')).toContainText('from your code')
})

test('a code from another tree keeps its own figures and gets no estimate', async ({ page }) => {
  await pastePob(page, 'poe.ninja config', mainCode)
  const list = page.locator('[data-estimates="unchecked"]')
  await expect(list).toBeVisible({ timeout: 30_000 })
  await expect(list.locator('[data-provenance="estimate"]')).toHaveCount(0)
  await expect(list).toContainText('passive tree is not the one')
})

test('past 25% the estimates hide behind the Full DPS steps until "Show anyway"', async ({ page }) => {
  await pastePob(page, 'poe.ninja config', onShippedTree(mainCode))
  const list = page.locator('[data-estimates="hidden"]')
  await expect(list).toBeVisible({ timeout: 30_000 })
  await expect(list.locator('[data-provenance="estimate"]')).toHaveCount(0)
  await expect(list.locator('[data-full-dps-hint]')).toContainText('Include in Full DPS')
  await list.getByRole('button', { name: 'Show anyway' }).click()
  await expect(list.locator('[data-provenance="estimate"]').first()).toBeVisible()
  await expect(list).toContainText('unreliable (main skill off by')
})
