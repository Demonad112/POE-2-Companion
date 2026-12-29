import { readFileSync } from 'node:fs'
import { pobToCharModel } from '@poe2/core'
import { describe, expect, it } from 'vitest'
import { BAD_PASTE, URL_TAB_SHOWN, analyseError, pasteBox } from '../src/components/ImportBar'
import { ANALYSE_FAILED } from '../src/lib/pasteText'
import { NINJA_IMPORT_BLOCKED } from '../src/lib/proxy'

// F12: the one paste box sends the code down the path its config toggle names.
describe('pasteBox', () => {
  it('treats poe.ninja config as the poe.ninja code path', () => {
    expect(pasteBox('ninja')).toEqual({ box: 'ninja' })
  })
  it('treats own or no config as the PoB2 path with that toggle', () => {
    expect(pasteBox('own')).toEqual({ box: 'pob', config: 'own' })
    expect(pasteBox('none')).toEqual({ box: 'pob', config: 'none' })
  })
})

// F10: the URL tab follows the one flag in lib/proxy.
describe('URL_TAB_SHOWN', () => {
  it('is hidden exactly while poe.ninja blocks imports', () => {
    expect(URL_TAB_SHOWN).toBe(!NINJA_IMPORT_BLOCKED)
  })
})

// A "Never break" rule in AGENTS.md: the tests above follow the flag, this one pins it.
describe('NINJA_IMPORT_BLOCKED', () => {
  it('keeps poe.ninja import off', () => {
    expect(NINJA_IMPORT_BLOCKED).toBe(true)
  })
})

// #242: a paste that can't be read says where to get a full code.
describe('a bad paste', () => {
  const nextStep = /Copy the full code from poe\.ninja’s character page, or .*Import\/Export, then Generate in the PoB2 app/
  const code = readFileSync(new URL('../../../packages/core/test/reference/pob2-own/code.txt', import.meta.url), 'utf8').trim()

  it('keeps its sentence and adds the next step', () => {
    expect(BAD_PASTE).toMatch(/^That isn’t a Path of Building code or a supported link\. /)
    expect(BAD_PASTE).toMatch(nextStep)
  })

  it('gives a long code that was cut off the same next step, without decoder terms', async () => {
    const err = await pobToCharModel(code.slice(0, 2000)).then(() => null, (e: Error) => e)
    expect(err).not.toBeNull()
    expect(analyseError(err!)).toMatch(/^That code is cut off or damaged\. /)
    expect(analyseError(err!)).toMatch(nextStep)
    expect(analyseError(err!)).not.toMatch(/inflate|base64/)
  })

  it('says what to do about any other failure, without the raw error (#254)', () => {
    expect(analyseError(new Error('boom'))).toBe(ANALYSE_FAILED)
    expect(ANALYSE_FAILED).toMatch(/^Could not analyse that build\. /)
    expect(ANALYSE_FAILED).toMatch(nextStep)
  })
})
