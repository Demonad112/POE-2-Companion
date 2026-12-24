/** A page still open across a deploy asks for chunks the new build replaced; one reload gets the new page. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reloadForMissingChunk } from '@/lib/chunkReload'

// The shape Next 16.5.1's Turbopack runtime throws, for scripts and stylesheets alike.
const chunkError = (file = '0726oke5t4w14.css') =>
  Object.assign(new Error(`Failed to load chunk /_next/static/chunks/${file} from module 123`), { name: 'ChunkLoadError' })

function browser(storage: Partial<Storage> | null = null) {
  const saved = new Map<string, string>()
  const reload = vi.fn()
  const sessionStorage = storage ?? {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => void saved.set(k, v),
  }
  vi.stubGlobal('window', { location: { reload }, sessionStorage })
  return reload
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('reloadForMissingChunk', () => {
  it.each(['0726oke5t4w14.css', '0qy-23ss2rewh.js'])('reloads once when %s fails, then lets the error page show', (file) => {
    const reload = browser()
    expect(reloadForMissingChunk(chunkError(file))).toBe(true)
    expect(reloadForMissingChunk(chunkError(file))).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('may reload again for a later deploy in the same tab', () => {
    const reload = browser()
    vi.stubEnv('NEXT_PUBLIC_BUILD_ID', 'aaa')
    expect(reloadForMissingChunk(chunkError())).toBe(true)
    vi.stubEnv('NEXT_PUBLIC_BUILD_ID', 'bbb')
    expect(reloadForMissingChunk(chunkError())).toBe(true)
    // Back on a build that already had its reload: no ping-pong between two builds.
    vi.stubEnv('NEXT_PUBLIC_BUILD_ID', 'aaa')
    expect(reloadForMissingChunk(chunkError())).toBe(false)
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('leaves every other error alone', () => {
    const reload = browser()
    expect(reloadForMissingChunk(new TypeError('Failed to fetch'))).toBe(false)
    expect(reloadForMissingChunk(new Error("Cannot read properties of undefined (reading 'x')"))).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })

  it('never reloads when the guard cannot be saved', () => {
    const refuse = () => {
      throw new DOMException('denied', 'SecurityError')
    }
    const refused = browser({ getItem: () => null, setItem: refuse })
    expect(reloadForMissingChunk(chunkError())).toBe(false)
    expect(refused).not.toHaveBeenCalled()

    const dropped = browser({ getItem: () => null, setItem: () => undefined })
    expect(reloadForMissingChunk(chunkError())).toBe(false)
    expect(dropped).not.toHaveBeenCalled()

    const reload = vi.fn()
    vi.stubGlobal('window', { location: { reload }, get sessionStorage() { return refuse() } })
    expect(reloadForMissingChunk(chunkError())).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})
