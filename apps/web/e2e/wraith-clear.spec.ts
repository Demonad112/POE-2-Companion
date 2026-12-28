import type { Page } from '@playwright/test'
import { ownCode } from './main-payload'
import { expect, openTab, test } from './fixtures'

/**
 * A4: the wraith never covers text or a control. On the character page (the "Load another character" row it used to
 * cover) and Home, at 1440, 1024, 800, 390 and 360 px wide, no text node's box or control meets the figure.
 */

async function covered(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const wraith = document.querySelector('.wraith')!
    const r = document.querySelector('.wraith-launcher')!.getBoundingClientRect()
    const out: string[] = []
    for (const el of document.querySelectorAll('body *')) {
      if (wraith.contains(el) || el.closest('.sr-only')) continue
      const control = el.matches('a, button, input, summary, select, textarea')
      const text = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())
      if (!control && !text) continue
      const e = el.getBoundingClientRect()
      if (e.width === 0 || e.height === 0) continue
      if (e.right > r.left && e.left < r.right && e.bottom > r.top && e.top < r.bottom) out.push(`${el.tagName}: ${el.textContent!.trim().slice(0, 40)}`)
    }
    return out
  })
}

for (const width of [1440, 1024, 800, 390, 360]) {
  test(`the wraith covers nothing at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('poe2-companion-toured', '1')
        sessionStorage.setItem('poe2-companion-tip-seen', '1')
      } catch {}
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 900 })

    await page.goto('')
    await expect(page.locator('.wraith-launcher')).toBeVisible({ timeout: 15_000 })
    // Polled: the figure is placed under the patch banner by a ResizeObserver, a frame or more after it first shows.
    await expect.poll(() => covered(page)).toEqual([])

    await page.goto('character/')
    await page.getByRole('button', { name: 'My own config', exact: true }).click()
    await page.getByLabel('PoB code, build link or character JSON').fill(ownCode)
    await page.getByRole('button', { name: 'Analyse code' }).click()
    await openTab(page, 'overview')
    await expect(page.locator('[data-showcase]')).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('.wraith-launcher')).toBeVisible()
    await expect.poll(() => covered(page)).toEqual([])
  })
}

test('in compact mode on a phone the wraith covers no header link', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone width only')
  await page.addInitScript(() => {
    localStorage.setItem('poe2-companion-toured', '1')
    sessionStorage.setItem('poe2-companion-tip-seen', '1')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('?compact=1')
  for (const width of [280, 360, 390, 479]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(page.locator('.wraith-launcher')).toBeVisible({ timeout: 15_000 })
    await expect.poll(() => covered(page), `${width}px`).toEqual([])
  }
})
