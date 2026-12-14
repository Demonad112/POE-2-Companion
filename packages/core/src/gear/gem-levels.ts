/**
 * Gem levels (PB-15 row 9): the level a code's enabled gems run at, with `Gem@corruptLevel` applied (PoB calculates at
 * `level + corruptLevel`, `CalcSetup.lua`), and whether a gem sits above the character's own level.
 *
 * Read from the code (`pob-export`). Whether a gem is above the character is decided by the gem level's own
 * `levelRequirement` (PoB `Data/Skills`, carried per level in `generated/skill-levels.json`) when the caller passes it
 * (`requirements`); for a gem it does not cover (skill-levels.json holds attack skills only), by comparing the gem level
 * with the character level, as before. No "N levels behind" is claimed.
 */

/** Skill name -> the character level each gem level needs, indexed by gem level - 1 (`skill-levels.json` `levels[i][4]`). */
export type GemLevelRequirements = Readonly<Record<string, readonly number[]>>

/** The character level a gem level needs, or null when the table does not cover it (0 counts as unknown). */
export function requiredCharacterLevel(requirements: GemLevelRequirements | undefined, name: string, gemLevel: number): number | null {
  const row = requirements?.[name]
  const value = row?.[Math.min(Math.max(gemLevel, 1), row.length) - 1]
  return typeof value === 'number' && value > 0 ? value : null
}

/** `skill-levels.json` `actives` -> `GemLevelRequirements` (the fifth entry of each level row). */
export function gemLevelRequirementsOf(actives: Readonly<Record<string, { levels: readonly (readonly (number | undefined)[])[] }>>): GemLevelRequirements {
  const out: Record<string, number[]> = {}
  for (const [name, row] of Object.entries(actives)) {
    const reqs = row.levels.map((l) => l[4] ?? 0)
    if (reqs.some((r) => r > 0)) out[name] = reqs
  }
  return out
}

import type { PobSocketGroup } from '../pob/snapshot.js'

export interface GemLevelRow {
  name: string
  /** The level the code shows. */
  level: number
  /** -1 or +1 from a corruption; 0 when none. */
  corruptLevel: number
  /** `level + corruptLevel`, never below 1: the level PoB calculates with. */
  effectiveLevel: number
  /** The character level the gem's base level needs (`levelRequirement`), or null when not known. */
  requiredLevel: number | null
  /** True when the gem needs a higher character level than the character has (by `requiredLevel` when known). */
  aboveCharacter: boolean
}

/** Enabled gems in enabled groups whose level is corrupted, or above the character's level. Other gems are unremarkable. */
export function auditGemLevels(
  groups: readonly PobSocketGroup[],
  characterLevel: number | null,
  requirements?: GemLevelRequirements,
): GemLevelRow[] {
  const out: GemLevelRow[] = []
  for (const g of groups) {
    if (!g.enabled) continue
    for (const gem of g.gems) {
      if (!gem.enabled || gem.level === null) continue
      const corruptLevel = gem.corruptLevel ?? 0
      const effectiveLevel = Math.max(gem.level + corruptLevel, 1)
      // PoB's SkillsTab checks the listed gem level. CalcSetup applies corruption to the calculation level.
      const requiredLevel = requiredCharacterLevel(requirements, gem.nameSpec, gem.level)
      const aboveCharacter = characterLevel !== null && (requiredLevel ?? gem.level) > characterLevel
      if (corruptLevel === 0 && !aboveCharacter) continue
      out.push({ name: gem.nameSpec, level: gem.level, corruptLevel, effectiveLevel, requiredLevel, aboveCharacter })
    }
  }
  return out
}
