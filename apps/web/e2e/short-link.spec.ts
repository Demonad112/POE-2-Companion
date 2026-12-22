import { expect, test } from './fixtures'
import { currentCode } from './main-payload'

/**
 * Short links (`/character/<id>`, worker/shares.ts). The local static server has no Worker, so the API is mocked with
 * page.route. Short links only exist in a build made with NEXT_PUBLIC_SHARE_API_BASE (the CI build has none), so the
 * mocked cases run only when the e2e run carries the same variable as the build it serves.
 */
const shortLinksBuilt = Boolean(process.env.NEXT_PUBLIC_SHARE_API_BASE) && !process.env.E2E_BASE_URL
const ID = 'PH4U100St7f'

async function fakeClipboard(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t: string) => void ((window as unknown as { copied: string }).copied = t) },
      configurable: true,
    })
  })
}
const copied = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { copied: string }).copied)

test.describe('short links (mocked API)', () => {
  test.skip(!shortLinksBuilt, 'needs a build with NEXT_PUBLIC_SHARE_API_BASE')

  test('character/?s=<id> fetches the share and opens the character', async ({ page }) => {
    await page.route('**/api/shares/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: currentCode, box: 'ninja', config: 'ninja', nf: '' }) }),
    )
    await page.goto(`character/?s=${ID}`)
    // A PoB code (not a poe.ninja fixture), so there is no "Main" heading: the Overview's build card is the proof.
    await expect(page.getByText('From a Path of Building code')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible()
  })

  test('an expired short link says so instead of an empty page', async ({ page }) => {
    await page.route('**/api/shares/**', (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"not found"}' }))
    await page.goto(`character/?s=${ID}`)
    await expect(page.getByText(/short link has expired/)).toBeVisible({ timeout: 30_000 })
  })

  test('Copy link gives the short link, and Copy long link the #pob= one', async ({ page }) => {
    await fakeClipboard(page)
    let posted: Record<string, unknown> | null = null
    await page.route('**/api/shares', (route) => {
      posted = route.request().postDataJSON()
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: ID }) })
    })
    await page.goto(`character/#pob=${currentCode}`)
    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByText('Link copied')).toBeVisible()
    expect(new URL(await copied(page)).pathname).toBe(`/character/${ID}`)
    expect(posted).toMatchObject({ code: currentCode, box: 'ninja', config: 'ninja' })
    await page.getByRole('button', { name: 'Copy long link' }).click()
    await expect.poll(() => copied(page)).toContain('#pob=')
  })

  test('with the API returning 404, Copy link falls back to the #pob= link', async ({ page }) => {
    await fakeClipboard(page)
    await page.route('**/api/shares', (route) => route.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html><title>404</title>' }))
    await page.goto(`character/#pob=${currentCode}`)
    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByText('Short link unavailable — long link copied')).toBeVisible()
    expect(new URL(await copied(page)).hash).toBe(`#pob=${currentCode}`)
  })
})

/** Post-deploy: the real Worker, D1 and headers (`E2E_BASE_URL=https://… npm run e2e -- short-link`). */
test.describe('short links (deployed)', () => {
  test.skip(!process.env.E2E_BASE_URL, 'post-deploy only')
  test.describe.configure({ mode: 'serial' })

  const security = ['x-content-type-options', 'x-frame-options', 'referrer-policy', 'strict-transport-security', 'content-security-policy']

  test('creates a share, 302s /character/<id>, and serves it back with security headers', async ({ request, baseURL }) => {
    const origin = new URL(baseURL!).origin
    const created = await request.post(`${origin}/api/shares`, { data: { code: currentCode }, headers: { Origin: origin } })
    expect(created.status()).toBe(201)
    const { id } = (await created.json()) as { id: string }
    expect(id).toMatch(/^[0-9A-Za-z]{11}$/)

    const short = await request.get(`${origin}/character/${id}`, { maxRedirects: 0 })
    expect(short.status()).toBe(302)
    expect(short.headers()['location']).toBe(`/character/?s=${id}`)

    const read = await request.get(`${origin}/api/shares/${id}`)
    expect(read.status()).toBe(200)
    expect(((await read.json()) as { code: string }).code).toBe(currentCode)

    const missing = await request.get(`${origin}/definitely-not-a-page`, { maxRedirects: 0 })
    expect(missing.status()).toBe(404)

    const page = await request.head(`${origin}/character/`)
    expect(page.status()).toBe(200)
    for (const r of [created, short, read, missing, page]) for (const h of security) expect(r.headers()[h], `${r.url()} ${h}`).toBeTruthy()
  })
})
