'use client'

import { useEffect, useState } from 'react'
import { BaseCatalog, type BaseData } from '@poe2/core'
import { loadDataFile } from '@/lib/useDataFile'
import { useRetryableLoad } from '@/lib/dataFailures'

/** The item bases (`bases.json`, shared with the Damage tab's fetch). Null until loaded or if it fails: the item requirement check is then simply absent. */
export function useBaseCatalog(enabled: boolean): BaseCatalog | null {
  const [catalog, setCatalog] = useState<BaseCatalog | null>(null)
  const [failed, setFailed] = useState(false)
  const attempt = useRetryableLoad('item base data', failed)
  useEffect(() => {
    if (!enabled) return
    let live = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a retry starts from "not failed"
    setFailed(false)
    loadDataFile<BaseData>('bases.json').then(
      (d) => live && setCatalog(new BaseCatalog(d)),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [enabled, attempt])
  return catalog
}
