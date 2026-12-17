import { expect, test } from './fixtures'

test('builds: pending banner, AND filters, empty hint, Use this build persists', async ({ page }) => {
  await page.goto('builds/')
  await expect(page.getByTestId('pending-banner')).toBeVisible()
  // F2: launch has passed, so the banner promises no date for the re-rank.
  await expect(page.getByTestId('pending-banner')).not.toContainText(/after launch/i)
  const cards = page.getByTestId('build-card')
  const total = await cards.count()
  expect(total).toBeGreaterThan(3)

  await page.getByLabel('Difficulty').selectOption('hard')
  await expect(page.getByTestId('empty-hint')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(cards).toHaveCount(total)

  await page.getByLabel('Play style').selectOption('totems')
  await expect(page.getByTestId('result-count')).toContainText('1 build')
  await page.getByRole('button', { name: 'Use this build' }).click()
  await expect(page.getByTestId('chosen-build')).toContainText('Druid')
  await page.reload()
  await expect(page.getByTestId('chosen-build')).toContainText('Druid')
})

test('/start links to builds with easy + league-start filters applied', async ({ page }) => {
  await page.goto('builds/?difficulty=easy&leaguestart=1')
  await expect(page.getByLabel('Difficulty')).toHaveValue('easy')
  await expect(page.getByLabel('Good for league start')).toBeChecked()
})

test('the chosen build shows on /campaign', async ({ page }) => {
  await page.goto('builds/')
  await page.getByLabel('Play style').selectOption('totems')
  await page.getByRole('button', { name: 'Use this build' }).click()
  await page.goto('campaign/')
  await expect(page.getByTestId('campaign-build')).toContainText('Grim Pillars')
})

test('the placeholder 1.0 class card cannot be chosen yet', async ({ page }) => {
  await page.goto('builds/')
  const card = page.getByTestId('build-card').filter({ hasText: 'Duelist and Shadow' })
  await expect(card.getByRole('button', { name: 'Coming after launch' })).toBeDisabled()
  await expect(card.getByRole('button', { name: 'Use this build' })).toHaveCount(0)
})
