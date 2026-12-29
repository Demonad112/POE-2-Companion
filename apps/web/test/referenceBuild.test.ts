import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { randomBytes } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_REFERENCE_CODE_CHARS,
  REFERENCE_ERROR_TEXT,
  REFERENCE_KEY,
  checkCodeShape,
  checkDecodedSize,
  clearReference,
  manualReference,
  readReference,
  writeReference,
  type ReferenceBuild,
} from '@/lib/referenceBuild'
import { slotForHash, targetForHash } from '@/lib/characterTab'

// B5 (A05, A06, A08, A09, A16): the reference slot never touches the personal character's saved data.

const CODE = readFileSync(new URL('../../../packages/core/test/reference/pob2-own/code.txt', import.meta.url), 'utf8').trim()
const OTHER = readFileSync(new URL('../../../packages/core/test/reference/poe2db-lich-essence-drain-96/code.txt', import.meta.url), 'utf8').trim()

/** A Storage stand-in that records every write. */
function fakeStorage(seed: Record<string, string> = {}, fail: Partial<Record<'get' | 'set' | 'remove', boolean>> = {}) {
  const data = new Map(Object.entries(seed))
  const store = {
    getItem: vi.fn((k: string) => {
      if (fail.get) throw new DOMException('denied', 'SecurityError')
      return data.has(k) ? data.get(k)! : null
    }),
    setItem: vi.fn((k: string, v: string) => {
      if (fail.set) throw new DOMException('full', 'QuotaExceededError')
      data.set(k, v)
    }),
    removeItem: vi.fn((k: string) => {
      if (fail.remove) throw new DOMException('denied', 'SecurityError')
      data.delete(k)
    }),
  }
  return { store, data }
}

// The personal character's real localStorage keys, with byte-exact values that must survive every reference call.
const PERSONAL = {
  'poe2-endgame-companion:v1': '{"character":{"snapshots":[{"k":"acct/Me","life":4200}]},"checklist":{}}',
  'poe2c.recentCharacters.v1': '[{"key":"acct/Me","name":"Me"}]',
  'poe2-constellation': '{"v":1,"records":[]}',
  'poe2c.itemBuilder.v1': '{"3":{"signature":"x","state":{}}}',
}

let local: ReturnType<typeof fakeStorage>
beforeEach(() => {
  local = fakeStorage(PERSONAL)
  vi.stubGlobal('localStorage', local.store)
  vi.stubGlobal('window', { localStorage: local.store })
})
afterEach(() => {
  // Every path must leave localStorage untouched: no write, no delete, and the same bytes.
  expect(local.store.setItem).not.toHaveBeenCalled()
  expect(local.store.removeItem).not.toHaveBeenCalled()
  expect(Object.fromEntries(local.data)).toEqual(PERSONAL)
  vi.unstubAllGlobals()
})

const valid = (over: Partial<ReferenceBuild> = {}): ReferenceBuild => ({ ...manualReference(CODE, new Date('2026-12-20T00:00:00Z')), ...over })

describe('reference slot storage', () => {
  it('round-trips write, read and clear under its own session key', () => {
    const { store, data } = fakeStorage()
    const w = writeReference(valid(), store)
    expect(w).toEqual({ ok: true, reference: valid() })
    expect([...data.keys()]).toEqual([REFERENCE_KEY])
    expect(readReference(store)).toEqual({ ok: true, reference: valid() })
    expect(clearReference(store)).toEqual({ ok: true, reference: null })
    expect(readReference(store)).toEqual({ ok: true, reference: null })
  })

  it('trims surrounding whitespace from a pasted code', () => {
    const { store } = fakeStorage()
    const w = writeReference(valid({ pobCode: `\n  ${CODE}  \n` }), store)
    expect(w.ok && w.reference?.pobCode).toBe(CODE)
  })

  it('reads missing data as an empty slot and corrupt data as a typed error', () => {
    expect(readReference(fakeStorage().store)).toEqual({ ok: true, reference: null })
    expect(readReference(fakeStorage({ [REFERENCE_KEY]: '{not json' }).store)).toEqual({ ok: false, error: 'invalid-schema' })
    expect(readReference(fakeStorage({ [REFERENCE_KEY]: JSON.stringify({ ...valid(), title: 5 }) }).store)).toEqual({ ok: false, error: 'invalid-schema' })
    expect(readReference(fakeStorage({ [REFERENCE_KEY]: JSON.stringify({ ...valid(), schemaVersion: 2 }) }).store)).toEqual({ ok: false, error: 'unsupported-format' })
    expect(readReference(fakeStorage({ [REFERENCE_KEY]: JSON.stringify({ ...valid(), pobCode: 'hello' }) }).store)).toEqual({ ok: false, error: 'invalid-code' })
    expect(readReference(fakeStorage({ [REFERENCE_KEY]: 'x'.repeat(MAX_REFERENCE_CODE_CHARS + 5_000) }).store)).toEqual({ ok: false, error: 'too-large' })
  })

  it('refuses bad candidates and keeps the previous valid reference', () => {
    const { store, data } = fakeStorage()
    writeReference(valid(), store)
    const before = data.get(REFERENCE_KEY)
    store.setItem.mockClear()
    expect(writeReference(valid({ pobCode: 'not a code at all' }), store)).toEqual({ ok: false, error: 'invalid-code' })
    expect(writeReference(valid({ pobCode: 'A'.repeat(MAX_REFERENCE_CODE_CHARS + 1) }), store)).toEqual({ ok: false, error: 'too-large' })
    expect(writeReference(valid({ pobCode: 'https://pobb.in/abc123' }), store)).toEqual({ ok: false, error: 'unsupported-format' })
    expect(writeReference(valid({ guideUrl: 'javascript:alert(1)' }), store)).toEqual({ ok: false, error: 'invalid-schema' })
    expect(writeReference({ ...valid(), schemaVersion: 2 } as unknown as ReferenceBuild, store)).toEqual({ ok: false, error: 'unsupported-format' })
    expect(store.setItem).not.toHaveBeenCalled()
    expect(data.get(REFERENCE_KEY)).toBe(before)
  })

  it('replaces a valid reference with another valid one in one write', () => {
    const { store } = fakeStorage()
    writeReference(valid(), store)
    const next = valid({ id: 'second', pobCode: OTHER })
    expect(writeReference(next, store)).toEqual({ ok: true, reference: next })
    expect(readReference(store)).toEqual({ ok: true, reference: next })
  })

  it('returns storage-unavailable for blocked or full storage, with no fallback', () => {
    expect(readReference(null)).toEqual({ ok: false, error: 'storage-unavailable' })
    expect(writeReference(valid(), null)).toEqual({ ok: false, error: 'storage-unavailable' })
    expect(clearReference(null)).toEqual({ ok: false, error: 'storage-unavailable' })
    expect(readReference(fakeStorage({}, { get: true }).store)).toEqual({ ok: false, error: 'storage-unavailable' })
    expect(writeReference(valid(), fakeStorage({}, { set: true }).store)).toEqual({ ok: false, error: 'storage-unavailable' })
    expect(clearReference(fakeStorage({}, { remove: true }).store)).toEqual({ ok: false, error: 'storage-unavailable' })
  })

  it('uses this tab’s session storage by default, never local storage', () => {
    const session = fakeStorage()
    vi.stubGlobal('window', { localStorage: local.store, sessionStorage: session.store })
    expect(writeReference(valid()).ok).toBe(true)
    expect(readReference()).toEqual({ ok: true, reference: valid() })
    expect(clearReference().ok).toBe(true)
    expect(session.store.setItem).toHaveBeenCalledTimes(1)
    expect(session.store.removeItem).toHaveBeenCalledTimes(1)
  })

  it('reports blocked session storage when reading the property throws', () => {
    vi.stubGlobal('window', {
      localStorage: local.store,
      get sessionStorage(): Storage {
        throw new DOMException('denied', 'SecurityError')
      },
    })
    expect(writeReference(valid())).toEqual({ ok: false, error: 'storage-unavailable' })
  })
})

describe('reference code checks', () => {
  it('accepts real PoB2 codes and rejects prose, links and oversize input', () => {
    expect(checkCodeShape(CODE)).toBeNull()
    expect(checkCodeShape(`  ${CODE}\n`)).toBeNull()
    expect(checkCodeShape('<script>alert(1)</script>')).toBe('invalid-code')
    expect(checkCodeShape('https://poe2db.tw/pob/QAHbeipJUr')).toBe('unsupported-format')
    expect(checkCodeShape(42)).toBe('invalid-code')
    expect(checkCodeShape('A'.repeat(MAX_REFERENCE_CODE_CHARS + 1))).toBe('too-large')
  })

  it('bounds the decoded size and checks it is a PoB document', async () => {
    expect(await checkDecodedSize(CODE)).toBeNull()
    const b64 = (buf: Buffer) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
    // A small code that inflates far past the cap (a zip bomb) is refused while it streams.
    const bomb = b64(deflateSync(Buffer.alloc(2_000_000, 0x20)))
    expect(await checkDecodedSize(bomb, 1_000_000)).toBe('too-large')
    // Valid compression, but not a Path of Building document.
    expect(await checkDecodedSize(b64(deflateSync(Buffer.from(`<html>${randomBytes(300).toString('hex')}</html>`))))).toBe('unsupported-format')
  })

  // #245: a cut-off code still has the shape of one, so it gets its own answer.
  it('tells a cut-off code from a paste that is no code, and says where to copy a full one', async () => {
    expect(await checkDecodedSize(CODE.slice(0, 2000))).toBe('cut-off')
    expect(REFERENCE_ERROR_TEXT['cut-off']).toMatch(/^That code is cut off or damaged\. Copy the full code from /)
  })
})

describe('slot hash', () => {
  it('names the slot without carrying any code, and is never a scroll target', () => {
    expect(slotForHash('#slot=reference')).toBe('reference')
    expect(slotForHash('#slot=personal')).toBe('personal')
    expect(slotForHash('#gear')).toBeNull()
    expect(targetForHash('#slot=reference')).toBeNull()
  })
})
