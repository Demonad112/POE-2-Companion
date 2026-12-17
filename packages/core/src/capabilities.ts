/**
 * F7: which character checks still read correctly, given the line the character is on and the data shipped.
 *
 * A character on a NEWER league line than the data is trusted only for checks listed in `ONE_ZERO_CONFIRMED`.
 * Unconfirmed means "not yet", never a guess. Since pob-1-0 Batch 2 the data is 1.0, so a 1.0 code (the
 * `test/reference/pob2-1-0` fixture) is on the same line and every check works; the set gates only a newer line. On the same line as the data the
 * checks work, except that the tree-based ones also need the tree check to be current.
 */
import { newerLineThanData } from './provenance/line.js'
import type { TreeCheck } from './tree/index.js'

export type CapabilityId = 'resistances' | 'life' | 'gearSlots' | 'gemLinks' | 'damage' | 'tree' | 'keystones'

export interface Capability {
  id: CapabilityId
  /** Plain label for the notice. */
  label: string
  works: boolean
  /** Why: the data covers the character's line, a real 1.0 code confirmed it, or nothing has confirmed it yet. */
  basis: 'current-data' | 'verified-1.0' | 'unconfirmed'
}

export interface Capabilities {
  /** True when the character is on a newer league line than the data. */
  newerLine: boolean
  items: Capability[]
  /** Labels, in order, of what reads correctly / does not yet. */
  works: string[]
  notYet: string[]
}

const LABELS: Record<CapabilityId, string> = {
  resistances: 'resistances',
  life: 'life',
  gearSlots: 'gear slots',
  gemLinks: 'gem links',
  damage: 'damage numbers',
  tree: 'passive tree',
  keystones: 'keystones',
}
const ORDER: CapabilityId[] = ['resistances', 'life', 'gearSlots', 'gemLinks', 'damage', 'tree', 'keystones']
const TREE_BASED: ReadonlySet<CapabilityId> = new Set(['tree', 'keystones'])

/**
 * Checks confirmed for a character on a newer line than the data. EMPTY on purpose: it was meant for 1.0 codes on
 * 0.5 data, and the data is 1.0 now (pob-1-0 Batch 2), so a 1.0 code takes the same-line path instead
 * (`test/capabilities.test.ts`). A check confirmed on 1.0 says nothing about a 1.1 code; add an id only with a passing
 * check on a committed code of that newer line.
 */
export const ONE_ZERO_CONFIRMED: ReadonlySet<CapabilityId> = new Set()

export function capabilitiesFor(
  declaredTree: string | null | undefined,
  dataLine: string | null | undefined,
  treeCheck: Pick<TreeCheck, 'status'>,
  confirmed: ReadonlySet<CapabilityId> = ONE_ZERO_CONFIRMED,
): Capabilities {
  const newer = newerLineThanData(declaredTree, dataLine) !== null
  const items = ORDER.map((id): Capability => {
    if (newer) {
      const ok = confirmed.has(id)
      return { id, label: LABELS[id], works: ok, basis: ok ? 'verified-1.0' : 'unconfirmed' }
    }
    const works = TREE_BASED.has(id) ? treeCheck.status === 'current' : true
    return { id, label: LABELS[id], works, basis: works ? 'current-data' : 'unconfirmed' }
  })
  return {
    newerLine: newer,
    items,
    works: items.filter((i) => i.works).map((i) => i.label),
    notYet: items.filter((i) => !i.works).map((i) => i.label),
  }
}
