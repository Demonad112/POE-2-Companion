'use client'

import { useEffect, useState } from 'react'
import { gemLevelRequirementsOf, type GemLevelRequirements } from '@poe2/core'
import { loadDataFile } from '@/lib/useDataFile'
import { useRetryableLoad } from '@/lib/dataFailures'

type SkillLevelsFile = {
  actives: Readonly<Record<string, { levels: readonly (readonly (number | undefined)[])[] }>>
}

/** Per-gem-level character level requirements (`skill-levels.json`, shared with the Damage tab's fetch). Null until loaded or if it fails: the gem-level check falls back to comparing gem level against character level. */
export function useGemLevelRequirements(enabled: boolean): GemLevelRequirements | null {
  const [requirements, setRequirements] = useState<GemLevelRequirements | null>(null)
  const [failed, setFailed] = useState(false)
  const attempt = useRetryableLoad('gem level data', failed)
  useEffect(() => {
    if (!enabled) return
    let live = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a retry starts from "not failed"
    setFailed(false)
    loadDataFile<SkillLevelsFile>('skill-levels.json').then(
      (d) => live && setRequirements(gemLevelRequirementsOf(d.actives)),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [enabled, attempt])
  return requirements
}
