import { afterEach, describe, expect, it, vi } from 'vitest'

// The proxy base is read at module load, so the env is cleared before a fresh import
// (the e2e environment sets NEXT_PUBLIC_NINJA_PROXY_BASE in the shell).
async function load() {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_NINJA_PROXY_BASE', '')
  const [{ fetchSiteCode, importProfile }, { PROXY_BASE, PROXY_ENABLED }] = await Promise.all([
    import('../src/components/ImportBar'),
    import('../src/lib/proxy'),
  ])
  return { fetchSiteCode, importProfile, PROXY_BASE, PROXY_ENABLED }
}

// With NEXT_PUBLIC_NINJA_PROXY_BASE unset (the default), nothing that needs the proxy makes a request.
describe('no import proxy configured', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('is off by default', async () => {
    const { PROXY_BASE, PROXY_ENABLED } = await load()
    expect(PROXY_BASE).toBe('')
    expect(PROXY_ENABLED).toBe(false)
  })

  it('answers a build-site link with "paste the code" and no fetch', async () => {
    const { fetchSiteCode } = await load()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const out = await fetchSiteCode({ site: 'pobbin', id: '_f7tT-Q58NvD' })
    expect(out).toMatchObject({ ok: false })
    expect(out.ok ? '' : out.error).toMatch(/paste the code/i)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('answers a poe.ninja profile URL with a paste prompt and no fetch', async () => {
    const { importProfile } = await load()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const out = await importProfile('https://poe.ninja/poe2/profile/Acct-1234/forbiddenrites/character/Name')
    expect(out).toMatchObject({ ok: false, canPaste: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
