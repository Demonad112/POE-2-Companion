import { describe, expect, it } from 'vitest'
import { sanitizeSharePreview, sharePreview, sharePreviewText } from '../src/index.js'

const src = (className: string | null, level: number | null, primary: string | null, exportMain?: string) =>
  ({
    identity: { name: 'SecretName', account: 'acct#1234', league: 'L', level, className, updatedUtc: null },
    dps: { primary: primary ? { name: primary } : null, mainSkill: exportMain ? { exportMain } : null },
  }) as never

describe('share preview (F11)', () => {
  it('carries character name, base class, ascendancy, level and main skill, and never the account', () => {
    const p = sharePreview(src('Lich', 96, 'Essence Drain'))
    expect(p).toEqual({ name: 'SecretName', cls: 'Witch', asc: 'Lich', level: 96, skill: 'Essence Drain' })
    expect(JSON.stringify(p)).not.toMatch(/acct/)
  })

  it('has no name for a PoB code (empty identity name)', () => {
    const p = sharePreview({ ...(src('Lich', 96, 'Essence Drain') as object), identity: { name: '', account: '', league: '', level: 96, className: 'Lich', updatedUtc: null } } as never)
    expect(p.name).toBeNull()
  })

  it('has no ascendancy before one is chosen, and a null class for an unknown name', () => {
    expect(sharePreview(src('Witch', 12, null))).toEqual({ name: 'SecretName', cls: 'Witch', asc: null, level: 12, skill: null })
    expect(sharePreview(src('Brand New Ascendancy', 80, 'Fireball'))).toEqual({ name: 'SecretName', cls: null, asc: 'Brand New Ascendancy', level: 80, skill: 'Fireball' })
  })

  it('falls back to the export main skill when no skill hits', () => {
    expect(sharePreview(src('Titan', 90, null, 'Boneshatter')).skill).toBe('Boneshatter')
  })

  it('sanitises: unknown fields dropped, odd characters and long text rejected, level bounded', () => {
    const p = sanitizeSharePreview({ cls: 'Witch', asc: '<script>alert(1)</script>', level: 101, skill: 'x'.repeat(49), name: 'Bob', account: 'acct#1' })
    expect(p).toEqual({ name: 'Bob', cls: 'Witch', asc: null, level: null, skill: null })
    expect(sanitizeSharePreview(null)).toEqual({ name: null, cls: null, asc: null, level: null, skill: null })
    expect(sanitizeSharePreview({ name: 'Ok_Name_99' }).name).toBe('Ok_Name_99')
    expect(sanitizeSharePreview({ name: '<b>x</b>' }).name).toBeNull()
    expect(sanitizeSharePreview({ name: 'two words' }).name).toBeNull()
    expect(sanitizeSharePreview({ name: 'x'.repeat(33) }).name).toBeNull()
    expect(sanitizeSharePreview({ level: 12.5 }).level).toBeNull()
    expect(sanitizeSharePreview({ skill: "Ancestral Warrior's  Totem" }).skill).toBe("Ancestral Warrior's Totem")
  })

  it('words the card, and gives none for an empty preview', () => {
    const t = sharePreviewText({ name: null, cls: 'Witch', asc: 'Lich', level: 96, skill: 'Essence Drain' })
    expect(t?.title).toBe('Level 96 Lich — PoE2 Endgame Companion')
    expect(t?.description).toBe('Lich (Witch), level 96, main skill Essence Drain. Open the build to see what to fix first.')
    expect(sharePreviewText({ name: 'Zaltys', cls: 'Witch', asc: 'Lich', level: 96, skill: 'Essence Drain' })?.title).toBe(
      'Zaltys, Level 96 Lich — PoE2 Endgame Companion',
    )
    expect(sharePreviewText({ name: null, cls: null, asc: null, level: null, skill: 'Fireball' })?.title).toBe('Shared build — PoE2 Endgame Companion')
    expect(sharePreviewText({ name: null, cls: null, asc: null, level: null, skill: null })).toBeNull()
    expect(sharePreviewText({ name: 'Zaltys', cls: null, asc: null, level: null, skill: null })).toBeNull()
  })
})
