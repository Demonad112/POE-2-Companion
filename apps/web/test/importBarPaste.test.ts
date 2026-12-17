import { describe, expect, it } from 'vitest'
import { URL_TAB_SHOWN, pasteBox } from '../src/components/ImportBar'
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
