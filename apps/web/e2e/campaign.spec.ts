import { expect, test } from './fixtures'

test('campaign shows the 1.0 rewards and the Act 5 route, and progress persists', async ({ page }) => {
  await page.goto('campaign/')
  await expect(page.locator('[data-campaign-banner]')).toContainText('Checked against 1.0 guides')
  await expect(page.locator('[data-checkpoint]')).toHaveCount(3)
  await expect(page.locator('[data-checkpoint="level"]')).toContainText('Filled after a live run')
  await expect(page.locator('[data-checkpoint="resistance"]')).toContainText('Cold Resistance')
  const first = page.locator('[data-campaign-step]').first()
  await first.getByRole('button', { name: /^Done:/ }).click()
  await page.reload()
  await expect(page.locator('[data-campaign-step]').first().getByRole('button', { name: /^Done:/ })).toHaveAttribute('aria-pressed', 'true')

  const acts = page.getByRole('navigation', { name: 'Acts' })
  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(acts.getByRole('button', { name: /Act 5/ })).toContainText('New in 1.0')
  await expect(page.locator('[data-campaign-step]')).toHaveCount(18)
  await expect(page.locator('[data-act-placeholder]')).toHaveCount(0)
  await acts.getByRole('button', { name: /Act 3/ }).click()
  await expect(page.locator('[data-act-tips]')).toBeVisible()
  await expect(page.locator('[data-act-mistake]')).toBeVisible()
})

test('reward tracker sums ticked rewards, and steps show zone, reward and choice badges', async ({ page }) => {
  await page.goto('campaign/')
  const tracker = page.locator('[data-reward-tracker]')
  const points = tracker.getByRole('progressbar', { name: 'Weapon set points' })
  await expect(points).toHaveAttribute('aria-valuenow', '0')
  await expect(points).toHaveAttribute('aria-valuemax', '24')
  await expect(tracker.getByRole('progressbar', { name: 'Spirit' })).toHaveAttribute('aria-valuemax', '100')

  const crowbell = page.locator('[data-campaign-step="campaign-a1-crowbell"]')
  await expect(crowbell.locator('[data-reward-badge]')).toContainText('+2 points')
  await expect(crowbell.locator('[data-step-zone]')).toContainText('The Hunting Grounds')
  await crowbell.getByRole('button', { name: /^Done:/ }).click()
  await page.locator('[data-campaign-step="campaign-a1-beira"]').getByRole('button', { name: /^Done:/ }).click()
  await expect(points).toHaveAttribute('aria-valuenow', '2')
  await expect(tracker.locator('[data-reward-stat="cold"]')).toContainText('+10%')

  await page.reload()
  await expect(points).toHaveAttribute('aria-valuenow', '2')
  await expect(page.getByRole('navigation', { name: 'Acts' }).getByRole('button', { name: /Act 1/ }).locator('[data-act-rewards]')).toContainText('2/')

  const acts = page.getByRole('navigation', { name: 'Acts' })
  await acts.getByRole('button', { name: /Act 2/ }).click()
  const altar = page.locator('[data-campaign-step="campaign-a2-charm-altar"]')
  await expect(altar.locator('[data-reward-badge="choice"]')).toBeVisible()
  await altar.locator('summary').click()
  await expect(altar.locator('[data-choice-note]')).toContainText('change this later')

  await acts.getByRole('button', { name: /Act 5/ }).click()
  await expect(page.locator('[data-step-detour]').first()).toContainText('Optional detour')
  await expect(page.locator('[data-step-zone]').filter({ hasText: 'Level' }).first()).toBeVisible()
})
