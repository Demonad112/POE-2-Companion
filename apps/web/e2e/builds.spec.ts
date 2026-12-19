import { expect, test } from './fixtures'

test('builds: rank banner, AND filters, empty hint, Use this build persists', async ({ page }) => {
  await page.goto('builds/')
  // F13: ranked on live 1.0, with dated sources.
  await expect(page.getByTestId('rank-banner')).toContainText('Ranked on live 1.0')
  // Basic hides the source list; Pro (detail-mode.spec) shows it.
  await expect(page.getByTestId('rank-banner').getByRole('link')).toHaveCount(0)
  const cards = page.getByTestId('build-card')
  await expect(cards.first().getByTestId('build-rank')).toContainText('#1')
  const total = await cards.count()
  expect(total).toBeGreaterThan(3)

  await page.getByLabel('Difficulty').selectOption('hard')
  await expect(page.getByTestId('empty-hint')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(cards).toHaveCount(total)

  await page.getByLabel('Class').selectOption('Druid')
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
  await page.getByLabel('Play style').selectOption('traps')
  await page.getByRole('button', { name: 'Use this build' }).click()
  await page.goto('campaign/')
  await expect(page.getByTestId('campaign-build')).toContainText('Fire Trap')
})
