import { describe, expect, it } from 'vitest'
import { abbrev } from '../src/components/character/gearImprovements'
describe('abbrev', () => {
  it('shortens common stat words and leaves the numbers', () => {
    expect(abbrev('+45 to maximum Life')).toBe('+45 to Max Life')
    expect(abbrev('20% increased Physical Damage')).toBe('20% inc Phys Dmg')
  })
})
