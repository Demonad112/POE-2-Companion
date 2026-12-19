import { afterEach, describe, expect, it, vi } from 'vitest'

function fakeWindow(stored: Record<string, string>, { throws = false } = {}) {
  const items = new Map(Object.entries(stored))
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => {
        if (throws) throw new Error('blocked')
        return items.get(k) ?? null
      },
      setItem: (k: string, v: string) => {
        if (throws) throw new Error('blocked')
        items.set(k, v)
      },
    },
  })
  return items
}

async function load() {
  vi.resetModules()
  return import('@/lib/detailMode')
}

afterEach(() => vi.unstubAllGlobals())

describe('detail mode (Basic/Pro)', () => {
  it('defaults to basic', async () => {
    fakeWindow({})
    const { detailMode } = await load()
    expect(detailMode.get().mode).toBe('basic')
    expect(detailMode.server().mode).toBe('basic')
  })

  it('persists a choice under its own key and reads it back after a reload', async () => {
    const items = fakeWindow({})
    const { setDetailMode, DETAIL_KEY } = await load()
    setDetailMode('pro')
    expect(items.get(DETAIL_KEY)).toBe('{"mode":"pro"}')
    const reloaded = await load()
    expect(reloaded.detailMode.get().mode).toBe('pro')
  })

  it('falls back to basic on a corrupt, unknown or unreadable value', async () => {
    for (const raw of ['not json', '{"mode":"expert"}', '"pro"', 'null']) {
      fakeWindow({ 'poe2-endgame-companion:detail:v1': raw })
      const { detailMode } = await load()
      expect(detailMode.get().mode).toBe('basic')
    }
    fakeWindow({}, { throws: true })
    const { detailMode, setDetailMode } = await load()
    expect(detailMode.get().mode).toBe('basic')
    expect(() => setDetailMode('pro')).not.toThrow()
  })

  it('pickDetail shows pro text in pro mode and falls back to basic', async () => {
    fakeWindow({})
    const { pickDetail } = await load()
    expect(pickDetail({ basic: 'b', pro: 'p' }, 'basic')).toBe('b')
    expect(pickDetail({ basic: 'b', pro: 'p' }, 'pro')).toBe('p')
    expect(pickDetail({ basic: 'b' }, 'pro')).toBe('b')
  })
})
