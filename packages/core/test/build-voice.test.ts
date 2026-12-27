/** CHAR-14: advice about a sample build says "this build", never "your build". */
import { describe, expect, it } from 'vitest'
import { buildVoice } from '../src/advice/voice.js'

describe('buildVoice (CHAR-14)', () => {
  it.each([
    ['A line on your amulet does nothing for your build.', 'A line on the amulet does nothing for this build.'],
    ['Your gloves wastes 12% fire resistance over the cap.', 'The gloves wastes 12% fire resistance over the cap.'],
    ['Survive bigger physical hits: your largest is 5,918.', 'Survive bigger physical hits: the largest is 5,918.'],
    ['Your build uses life stats.', 'This build uses life stats.'],
    ['These figures aren\'t measured on your own build.', 'These figures aren\'t measured on this build.'],
    ['Read from your PoB code, not recalculated.', 'Read from the PoB code, not recalculated.'],
  ])('%s', (yours, theirs) => {
    expect(buildVoice(yours)).toBe(theirs)
  })

  it('leaves a sentence without "your" alone', () => {
    const text = 'Lightning resistance is −41%. Raise it before maps.'
    expect(buildVoice(text)).toBe(text)
  })
})
