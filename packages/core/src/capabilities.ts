/**
 * F7: which character checks still read correctly, given the line the character is on and the data shipped.
 *
 * A character on a NEWER league line than the data (a 1.0 code on 0.5 data) is trusted only for checks listed in
 * `ONE_ZERO_CONFIRMED`. That set is empty until each check has been run against a real 1.0 PoB code (see
 * `test/reference/pob2-1-0/README.md`): unconfirmed means "not yet", never a guess. On the same line as the data the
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
 * Checks confirmed against a real 1.0 PoB code. EMPTY on purpose: no 1.0 code existed when this was written
 * (launch 2026-12-11). Add an id only with a passing check in `test/capabilities.test.ts` on a committed 1.0 code.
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
