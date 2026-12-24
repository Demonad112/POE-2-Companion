import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ANALYZABLE_BUILDS } from '@/lib/catalogBuilds'
import { REFERENCE_KEY, manualReference } from '@/lib/referenceBuild'
import { useReference } from '@/lib/useReference'

// The unit tests have no DOM, so this runs the hook on a minimal host: state in call order, effects once after the
// first render. `host.render()` reads the hook again after anything has changed its state.
const host = vi.hoisted(() => {
  let cells: unknown[] = []
  let at = 0
  let effects: (() => void)[] = []
  const cell = <T,>(init: () => T) => {
    const i = at++
    if (!(i in cells)) cells[i] = init()
    return i
  }
  return {
    react: {
      useState: (init: unknown) => {
        const i = cell(() => init)
        return [cells[i], (v: unknown) => (cells[i] = v)]
      },
      useRef: (init: unknown) => cells[cell(() => ({ current: init }))],
      useCallback: (fn: unknown) => fn,
      useEffect: (fn: () => void) => void cell(() => effects.push(fn)),
    },
    reset: () => ((cells = []), (effects = [])),
    render: <T,>(hook: () => T): T => {
      at = 0
      const out = hook()
      if (!effects.length) return out
      for (const run of effects.splice(0)) run()
      at = 0
      return hook()
    },
  }
})
vi.mock('react', () => host.react)

const [first, second] = ANALYZABLE_BUILDS
const codeOf = (path: string) => readFileSync(resolve(__dirname, `../public${path}`), 'utf8').trim()
const PASTED = codeOf(ANALYZABLE_BUILDS[4]!.pob.codePath)

let answers: Map<string, (r: Response) => void>
let session: Map<string, string>
const read = () => host.render(useReference)
const answer = (b: typeof first) => answers.get(b!.pob.codePath)!(new Response(codeOf(b!.pob.codePath)))

beforeEach(() => {
  host.reset()
  answers = new Map()
  session = new Map()
  vi.stubGlobal('window', {
    sessionStorage: {
      getItem: (k: string) => session.get(k) ?? null,
      setItem: (k: string, v: string) => void session.set(k, v),
      removeItem: (k: string) => void session.delete(k),
    },
  })
  vi.stubGlobal('fetch', (url: string) => new Promise<Response>((done) => answers.set(url, done)))
})
afterEach(() => vi.unstubAllGlobals())

describe('useReference', () => {
  it('is busy while a listed build loads, then opens it', async () => {
    const loading = read().openBuild(first!)
    expect(read().busyId).toBe(first!.id)
    answer(first)
    expect(await loading).toBe(true)
    expect(read()).toMatchObject({ busyId: null, reference: { title: first!.name } })
  })

  it('a code pasted while a listed build loads wins, and nothing stays busy', async () => {
    const loading = read().openBuild(first!)
    const wanted = read().claim()
    // Before the paste has even been checked: the buttons must not wait for a load that no longer counts.
    expect(read().busyId).toBeNull()
    answer(first)
    expect(await loading).toBe(false)
    expect(wanted()).toBe(true)
    expect(read().open(manualReference(PASTED))).toBeNull()
    expect(read()).toMatchObject({ busyId: null, reference: { source: 'manual' }, pasted: { source: 'manual' } })
  })

  it('only the last of two listed builds opens, even when the first answers late', async () => {
    const one = read().openBuild(first!)
    const two = read().openBuild(second!)
    expect(read().busyId).toBe(second!.id)
    answer(second)
    expect(await two).toBe(true)
    answer(first)
    expect(await one).toBe(false)
    expect(read()).toMatchObject({ busyId: null, reference: { title: second!.name } })
  })

  it('keeps the pasted build to go back to after a listed one replaces it', async () => {
    read().open(manualReference(PASTED))
    const loading = read().openBuild(first!)
    answer(first)
    await loading
    expect(read()).toMatchObject({ reference: { source: 'catalog' }, pasted: { source: 'manual' } })
  })

  it('a failed load keeps the open build and says so', async () => {
    read().open(manualReference(PASTED))
    const stored = session.get(REFERENCE_KEY)
    const loading = read().openBuild(first!)
    answers.get(first!.pob.codePath)!(new Response('', { status: 404 }))
    expect(await loading).toBe(false)
    expect(read()).toMatchObject({ busyId: null, reference: { source: 'manual' }, error: expect.stringContaining(first!.name) })
    expect(session.get(REFERENCE_KEY)).toBe(stored)
  })
})
