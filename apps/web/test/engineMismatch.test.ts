import { expect, it, vi } from 'vitest'
import { ENGINE_ON, usePobEngine, usePobEngineStatus } from '@/lib/usePobEngine'
import { calcInBrowser } from '@/lib/pobEngineBrowser'

const code = 'reference-build'
const previousPin = 'e149e23ace8f0af29a50b385d0703c28b3b74701'
const dataPin = '60e8e7c4b761f12421c6b883e17cf6fa7a94ab65'

vi.mock('../pob-calc.lock.json', () => ({
  default: {
    tag: 'pob-calc-v0.28.0-1',
    pinCommit: 'e149e23ace8f0af29a50b385d0703c28b3b74701',
    sha256: 'a33bc12e3c13977fc5e2f1f4c9d0a30922a4866ed9422be32e6ffdd663301676',
  },
}))
vi.mock('../../../packages/data/generated/version.json', () => ({
  default: { pobCommit: '60e8e7c4b761f12421c6b883e17cf6fa7a94ab65', treeVersion: '1_0' },
}))
vi.mock('@/lib/pobEngineBrowser', async (original) => ({
  ...await original<typeof import('@/lib/pobEngineBrowser')>(),
  calcInBrowser: vi.fn(),
}))
vi.mock('react', async (original) => ({
  ...await original<typeof import('react')>(),
  useContext: () => 'reference-build',
  useEffect: (effect: () => void) => effect(),
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}))

it('reports a mismatched build without attempting a browser calculation', () => {
  expect(ENGINE_ON).toBe(false)
  expect(usePobEngine(code)).toBeNull()
  expect(usePobEngineStatus()).toEqual({ status: 'mismatch', engine: previousPin, data: dataPin })
  expect(calcInBrowser).not.toHaveBeenCalled()
})
