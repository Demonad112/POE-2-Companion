/** C12: the Progress tab says an unnamed character is never saved, as the import form does. */
import { describe, expect, it } from 'vitest'
import { sinceLastHint } from '@/components/character/tabs/ProgressTab'
import { savedToHistory } from '@/lib/useCharacterHistory'

describe('Progress hint before a change', () => {
  it('tells an unnamed import that it is not saved, and a named one to import under the same name', () => {
    expect(savedToHistory({ account: 'pob', name: '' })).toBe(false)
    expect(savedToHistory({ account: 'pob', name: 'Shield Wall' })).toBe(true)
    expect(sinceLastHint(false)).toMatch(/no name, so it isn't saved/)
    expect(sinceLastHint(true)).toMatch(/under the same name/)
  })
})
