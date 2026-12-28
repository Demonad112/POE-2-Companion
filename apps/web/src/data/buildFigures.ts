/**
 * What each listed build's own code says, for its row in the builds list. Core works these out, not this file:
 * `test/buildFigures.test.ts` runs the analysis on every shipped code and fails when a figure here differs. After a data
 * or PoB update, copy the figures that test prints.
 */
export interface BuildFigures {
  defence: string
  gear: string | null
  /** Null when the code has no hit DPS for a main skill; only the browser calculator can grade it then. */
  damage: string | null
  /** Null when the code names no main skill with a damage figure. */
  mainSkill: string | null
  /** The main skill deals damage over time only, which the damage grade doesn't count. */
  dotOnly: boolean
  dps: number | null
  /** The smallest of the largest hits it survives, and that hit's type. */
  hit: number
  hitType: string
}

export const BUILD_FIGURES: Readonly<Record<string, BuildFigures>> = {
  'shadow-fire-trap-22': { defence: 'D', gear: 'D', damage: 'D', mainSkill: 'Fire Trap', dotOnly: false, dps: 292, hit: 408, hitType: 'lightning' },
  'oracle-detonate-dead-90': { defence: 'S', gear: 'B', damage: 'S', mainSkill: 'Detonate Dead', dotOnly: false, dps: 982754, hit: 5918, hitType: 'physical' },
  'lich-essence-drain-96': { defence: 'S', gear: 'C', damage: null, mainSkill: 'Essence Drain', dotOnly: true, dps: null, hit: 13925, hitType: 'physical' },
  'lich-despair-96': { defence: 'S', gear: 'B', damage: null, mainSkill: null, dotOnly: false, dps: null, hit: 9953, hitType: 'physical' },
  'smith-of-kitava-shield-wall-99': { defence: 'S', gear: 'A', damage: 'B', mainSkill: 'Shield Wall', dotOnly: false, dps: 230069, hit: 8405, hitType: 'physical' },
}
