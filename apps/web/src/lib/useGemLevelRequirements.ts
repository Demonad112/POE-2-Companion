'use client'

import { useMemo } from 'react'
import { gemLevelRequirementsOf, type GemLevelRequirements } from '@poe2/core'
import { useDataFile } from '@/lib/useDataFile'

type SkillLevelsFile = {
  actives: Readonly<Record<string, { levels: readonly (readonly (number | undefined)[])[] }>>
}

/** Per-gem-level character level requirements (`skill-levels.json`, shared with the Damage tab's fetch). Null until loaded or if it fails: the gem-level check falls back to comparing gem level against character level. */
export function useGemLevelRequirements(enabled: boolean): GemLevelRequirements | null {
  const data = useDataFile<SkillLevelsFile>('skill-levels.json', enabled)
  return useMemo(() => (data ? gemLevelRequirementsOf(data.actives) : null), [data])
}
