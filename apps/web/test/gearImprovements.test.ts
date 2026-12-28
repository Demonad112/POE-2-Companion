import { describe, expect, it } from 'vitest'
import { abbrev } from '../src/components/character/gearImprovements'
describe('abbrev', () => {
  it('shortens common stat words, leaves the numbers and spells out increased (CHAR-21)', () => {
    expect(abbrev('+45 to maximum Life')).toBe('+45 to Max Life')
    expect(abbrev('20% increased Physical Damage')).toBe('20% increased Phys Dmg')
  })
})
