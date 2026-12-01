import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchSiteCode, importProfile } from '../src/components/ImportBar'
import { PROXY_BASE, PROXY_ENABLED } from '../src/lib/proxy'

// With NEXT_PUBLIC_NINJA_PROXY_BASE unset (the default), nothing that needs the proxy makes a request.
describe('no import proxy configured', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is off by default', () => {
    expect(PROXY_BASE).toBe('')
    expect(PROXY_ENABLED).toBe(false)
  })

  it('answers a build-site link with "paste the code" and no fetch', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const out = await fetchSiteCode({ site: 'pobbin', id: '_f7tT-Q58NvD' })
    expect(out).toMatchObject({ ok: false })
    expect(out.ok ? '' : out.error).toMatch(/paste the code/i)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('answers a poe.ninja profile URL with a paste prompt and no fetch', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const out = await importProfile('https://poe.ninja/poe2/profile/Acct-1234/forbiddenrites/character/Name')
    expect(out).toMatchObject({ ok: false, canPaste: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
