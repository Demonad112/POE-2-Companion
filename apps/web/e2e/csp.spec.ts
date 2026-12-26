import { expect, test } from '@playwright/test'

// WQA1-1: each page's <meta> CSP (scripts/csp-hashes.mjs) lists the hashes of its own inline scripts. serve.mjs sends
// no headers, so this checks that <meta> alone: none of the page's scripts is blocked, and any other inline script is.
for (const path of ['/', '/atlas/', '/builds/', '/campaign/', '/character/', '/dashboard/', '/reliquary/', '/no-such-page/']) {
  test(`${path} runs its own inline scripts and no others`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { blocked: string[] }
      w.blocked = []
      document.addEventListener('securitypolicyviolation', (e) => w.blocked.push(e.effectiveDirective))
    })
    await page.goto(`.${path}`)
    await page.waitForLoadState('load')
    const blocked = () => page.evaluate(() => (window as unknown as { blocked: string[] }).blocked)
    expect((await blocked()).filter((d) => d.startsWith('script-src'))).toEqual([])

    await page.evaluate(() => {
      const s = document.createElement('script')
      s.textContent = 'window.injected = true'
      document.body.append(s)
    })
    await expect.poll(blocked).toContain('script-src-elem')
    expect(await page.evaluate(() => 'injected' in window)).toBe(false)
  })
}
