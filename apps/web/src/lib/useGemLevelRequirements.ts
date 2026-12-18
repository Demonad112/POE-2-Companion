'use client'

import { useEffect, useState } from 'react'
import { gemLevelRequirementsOf, type GemLevelRequirements } from '@poe2/core'
import { loadDataFile } from '@/lib/useDataFile'

type SkillLevelsFile = {
  actives: Readonly<Record<string, { levels: readonly (readonly (number | undefined)[])[] }>>
}

/** Per-gem-level character level requirements (`skill-levels.json`, shared with the Damage tab's fetch). Null until loaded or if it fails: the gem-level check falls back to comparing gem level against character level. */
export function useGemLevelRequirements(enabled: boolean): GemLevelRequirements | null {
  const [requirements, setRequirements] = useState<GemLevelRequirements | null>(null)
  useEffect(() => {
    if (!enabled) return
    let live = true
    loadDataFile<SkillLevelsFile>('skill-levels.json').then(
      (d) => live && setRequirements(gemLevelRequirementsOf(d.actives)),
      () => {},
    )
    return () => {
      live = false
    }
  }, [enabled])
  return requirements
}
