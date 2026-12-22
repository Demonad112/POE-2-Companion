import type { SkillDamage } from '@poe2/core'

/** A skill that never crits reports a multiplier of 0, and "×0" reads as a fault. Its multiplier isn't shown. */
export const critMultiplierText = (s: Pick<SkillDamage, 'critChance' | 'critMultiplier'>): string | null =>
  s.critChance === 0 || s.critMultiplier === null ? null : `×${s.critMultiplier}`
