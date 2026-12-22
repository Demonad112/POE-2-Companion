'use client'

import { useMemo } from 'react'
import { BaseCatalog, type BaseData } from '@poe2/core'
import { useDataFile } from '@/lib/useDataFile'

/** The item bases (`bases.json`, shared with the Damage tab's fetch). Null until loaded or if it fails: the item requirement check is then simply absent. */
export function useBaseCatalog(enabled: boolean): BaseCatalog | null {
  const data = useDataFile<BaseData>('bases.json', enabled)
  return useMemo(() => (data ? new BaseCatalog(data) : null), [data])
}
