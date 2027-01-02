/** The item builder (core/gear/builder.ts): plan one ring against a character short on resistance. */

import { describe, expect, it } from 'vitest'
import { analyzeDefense } from '../src/defense/index.js'
import { analyzeItem } from '../src/gear/analyze.js'
import { BaseCatalog } from '../src/gear/bases.js'
import { baseChoices, builderBlock, evaluate, initialState, normalizeState, planLines, replacementReason, layoutOf, statCategory, builderTradeLink, type BuilderContext } from '../src/gear/builder.js'
import { ModTiers, type ModTierData } from '../src/gear/tiers.js'
import { normalizeItems } from '../src/model/slots.js'
import type { CharModel } from '../src/model/types.js'
import { encodePobExport, replaceSlotItem } from '../src/pob/item-edit.js'
import { decodePobExport } from '../src/pob/export.js'

const FIRE = 'base_fire_damage_resistance_%'
const COLD = 'base_cold_damage_resistance_%'
const LIFE = 'base_maximum_life'
const CDMG = 'attack_minimum_added_cold_damage'
const MANA = 'base_maximum_mana'
const SPEED = 'attack_speed_+%'

const tiers = new ModTiers({
  version: 1,
  generatedFrom: ['inline'],
  note: '',
  baseTags: { 'Ring A': ['ring'], 'Ring B': ['ring'], 'Ring C': ['ring'], 'Ring D': ['ring'], 'Ring E': ['ring'] },
  baseClass: { 'Ring A': 'Ring', 'Ring B': 'Ring', 'Ring C': 'Ring', 'Ring D': 'Ring', 'Ring E': 'Ring' },
  mods: {
    Fire1: { g: 'FireResistance', t: 's', lvl: 1, name: 'a', stats: [[FIRE, 6, 10]], text: '+(6-10)% to Fire Resistance', spawn: [['ring', 1]] },
    Fire2: { g: 'FireResistance', t: 's', lvl: 40, name: 'b', stats: [[FIRE, 16, 20]], text: '+(16-20)% to Fire Resistance', spawn: [['ring', 1]] },
    Fire3: { g: 'FireResistance', t: 's', lvl: 80, name: 'c', stats: [[FIRE, 36, 40]], text: '+(36-40)% to Fire Resistance', spawn: [['ring', 1]] },
    Cold1: { g: 'ColdResistance', t: 's', lvl: 1, name: 'a', stats: [[COLD, 6, 10]], text: '+(6-10)% to Cold Resistance', spawn: [['ring', 1]] },
    Cold3: { g: 'ColdResistance', t: 's', lvl: 80, name: 'c', stats: [[COLD, 36, 40]], text: '+(36-40)% to Cold Resistance', spawn: [['ring', 1]] },
    Speed1: { g: 'AttackSpeed', t: 's', lvl: 20, name: 's', stats: [[SPEED, 5, 7]], text: '(5-7)% increased Attack Speed', spawn: [['ring', 1]] },
    Mana1: { g: 'Mana', t: 'p', lvl: 1, name: 'm', stats: [[MANA, 20, 30]], text: '+(20-30) to maximum Mana', spawn: [['ring', 1]] },
    Life1: { g: 'Life', t: 'p', lvl: 10, name: 'l', stats: [[LIFE, 20, 30]], text: '+(20-30) to maximum Life', spawn: [['ring', 1]] },
    Life2: { g: 'Life', t: 'p', lvl: 70, name: 'l2', stats: [[LIFE, 70, 80]], text: '+(70-80) to maximum Life', spawn: [['ring', 1]] },
    Cdmg1: { g: 'ColdDamage', t: 'p', lvl: 5, name: 'cd', stats: [[CDMG, 5, 6]], text: 'Adds (5-6) Cold damage to Attacks', spawn: [['ring', 1]] },
    Cdmg2: { g: 'ColdDamage', t: 'p', lvl: 75, name: 'cd2', stats: [[CDMG, 15, 19]], text: 'Adds (15-19) Cold damage to Attacks', spawn: [['ring', 1]] },
    NotOnRing: { g: 'Weapon', t: 'p', lvl: 1, name: 'w', stats: [['local_physical', 1, 2]], text: 'weapon', spawn: [['ring', 0], ['default', 1]] },
  },
} satisfies ModTierData)

const catalog = new BaseCatalog({
  version: 1,
  generatedFrom: 'inline',
  bases: {
    'Ring A': { type: 'Ring', subType: null, implicit: ['+(7-13)% to Chaos Resistance'], armour: null, weapon: null, req: { level: 20 }, obtainable: true },
    'Ring B': { type: 'Ring', subType: null, implicit: ['+(1-2) to Strength'], armour: null, weapon: null, req: { level: 40, str: 100 }, obtainable: true },
    'Ring C': { type: 'Ring', subType: null, implicit: ['+(2-3) to Dexterity'], armour: null, weapon: null, req: { level: 60 }, obtainable: true },
    'Ring D': { type: 'Ring', subType: null, implicit: ['+(2-3) to Intelligence'], armour: null, weapon: null, req: { level: 80 }, obtainable: true },
    'Ring E': { type: 'Ring', subType: null, implicit: ['+(2-3) to Dexterity'], armour: null, weapon: null, req: { level: 90 }, obtainable: false },
  },
})

const ring = (rarity: number, corrupted: boolean, ids: string[], ilvl = 60) => ({
  itemSlot: 8,
  itemData: {
    name: 'Test Ring', typeLine: 'Ring A', baseType: 'Ring A', ilvl, frameType: rarity, corrupted,
    mods: { explicit: ids.map((id) => ({ id, stats: Object.fromEntries(tiers.raw(id)!.stats.map(([s, min]) => [s, min])) })) },
  },
})

function ctxFor(item: ReturnType<typeof ring>, over: Partial<Record<'fire' | 'cold', number>> = {}): BuilderContext {
  const model = {
    defensiveStats: {
      fireResistance: over.fire ?? 40, fireResistanceMax: 75, fireResistanceOverCap: 0,
      coldResistance: over.cold ?? 75, coldResistanceMax: 75, coldResistanceOverCap: 0,
      lightningResistance: 75, lightningResistanceMax: 75, lightningResistanceOverCap: 0,
      chaosResistance: 75, chaosResistanceMax: 75, chaosResistanceOverCap: 0,
    },
    items: [item],
  } as unknown as CharModel
  const defense = analyzeDefense(model)
  const equippedRaw = normalizeItems(model)[0]!
  return { slotId: 8, equipped: analyzeItem(equippedRaw, tiers, defense), equippedRaw, tiers, catalog, defense }
}

describe('categories and layout', () => {
  it('reads a stat id as defence, offence or other', () => {
    expect(statCategory([FIRE])).toBe('defence')
    expect(statCategory([LIFE])).toBe('defence')
    expect(statCategory([CDMG])).toBe('offence')
    expect(statCategory([SPEED])).toBe('offence')
    expect(statCategory([MANA])).toBe('other')
  })
  it('gives a rare three prefixes and three suffixes', () => {
    const c = ctxFor(ring(2, false, ['Fire2']))
    expect(layoutOf(c)).toMatchObject({ prefix: 3, suffix: 3 })
  })
  it('refuses weapons and a base with no data', () => {
    expect(builderBlock({ ...ctxFor(ring(2, false, [])), slotId: 7 })).toMatch(/not weapons/)
    expect(builderBlock(ctxFor(ring(2, false, [])))).toBeNull()
  })
})

describe('bases', () => {
  it('lists the current base then the top 3 obtainable of the same type, highest level first', () => {
    const c = ctxFor(ring(2, false, []))
    const names = baseChoices(c, 'Ring A').map((b) => b.name)
    expect(names).toEqual(['Ring A', 'Ring D', 'Ring C', 'Ring B'])
  })
  it('flags an attribute the character lacks only when attributes are known', () => {
    const c = { ...ctxFor(ring(2, false, [])), attributes: { str: 50 } }
    expect(baseChoices(c, 'Ring A').find((b) => b.name === 'Ring B')!.unmetAttributes).toEqual([{ attribute: 'strength', need: 100, have: 50 }])
    expect(baseChoices(ctxFor(ring(2, false, [])), 'Ring A').every((b) => b.unmetAttributes.length === 0)).toBe(true)
  })
})

describe('Best', () => {
  const c = ctxFor(ring(2, false, ['Fire2', 'Mana1']), { fire: 40, cold: 40 })
  const state = initialState(c)

  it('fills missing resistances first, one affix per group, T1 of each', () => {
    const { lines } = planLines(c, state, 'best')
    const groups = lines.filter(Boolean).map((id) => tiers.raw(id!)!.g)
    expect(new Set(groups).size).toBe(groups.length)
    // Suffix lines come last: fire and cold are the two resistances under cap.
    const suffixes = lines.slice(3).filter(Boolean).map((id) => tiers.raw(id!)!.g)
    expect(suffixes.slice(0, 2).sort()).toEqual(['ColdResistance', 'FireResistance'])
    expect(lines).toContain('Fire3')
    expect(lines).toContain('Cold3')
  })

  it('moves the defence/offence share the preference of the leading lines', () => {
    const off = planLines(c, { ...state, fillResistances: false, defence: 0 }, 'best').lines.slice(0, 3)
    expect(off[0]).toBe('Cdmg2')
    const def = planLines(c, { ...state, fillResistances: false, defence: 100 }, 'best').lines.slice(0, 3)
    expect(def[0]).toBe('Life2')
  })
})

describe('Next step', () => {
  it('changes one or two lines of the equipped item and respects its item level', () => {
    const c = ctxFor(ring(2, false, ['Fire1', 'Mana1']), { fire: 40, cold: 40 })
    const s = initialState(c)
    const { lines } = planLines(c, s, 'next')
    const before = s.lines
    const changed = lines.filter((id, i) => id !== before[i])
    expect(changed.length).toBeGreaterThanOrEqual(1)
    expect(changed.length).toBeLessThanOrEqual(2)
    // item level 60: Fire3 (80) and Cold3 (80) are out of reach, so no tier above 60 is offered.
    for (const id of lines) if (id) expect(tiers.raw(id)!.lvl).toBeLessThanOrEqual(60)
  })
})

describe('rules', () => {
  it('treats a corrupted item as a replacement and never as an edit', () => {
    const c = ctxFor(ring(2, true, ['Fire2']))
    expect(replacementReason(c)).toMatch(/corrupted/)
    expect(evaluate(c, initialState(c)).replacement).toMatch(/replacement/)
  })
  it('treats a unique as a replacement starting empty', () => {
    const c = ctxFor(ring(3, false, ['Fire2']))
    expect(replacementReason(c)).toMatch(/unique/)
    expect(initialState(c).lines.every((l) => l === null)).toBe(true)
  })
  it('drops a line that repeats a group or cannot roll on the base', () => {
    const c = ctxFor(ring(2, false, []))
    const s = { ...initialState(c), lines: ['Mana1', 'Life1', 'Mana1', null, null, null] }
    const { state, dropped } = normalizeState(c, s)
    expect(state.lines[2]).toBeNull()
    expect(dropped.join()).toMatch(/already on the item/)
    const bad = normalizeState(c, { ...initialState(c), lines: ['NotOnRing', null, null, null, null, null] })
    expect(bad.state.lines[0]).toBeNull()
    expect(bad.dropped.join()).toMatch(/can't roll/)
  })
  it('allows a choice that drops a resistance below cap and says by how much', () => {
    const c = ctxFor(ring(2, false, ['Fire2']), { fire: 75 })
    const s = { ...initialState(c), lines: [null, null, null, null, null, null] }
    const r = evaluate(c, s)
    // Fire 75 with a +16 fire line on the item: taking it off leaves the cap by 16 at the line's rolled 16.
    expect(r.warnings.join(' ')).toMatch(/Fire resistance ends \d+% below the cap/)
    expect(r.resistances.find((x) => x.type === 'fire')!.underAfter).toBe(16)
  })
  it('shows every tier of a line, each with its item level, and marks unreachable ones', () => {
    const c = ctxFor(ring(2, false, ['Fire1']))
    const r = evaluate(c, initialState(c))
    const line = r.lines.find((l) => l.group === 'FireResistance')!
    expect(line.tierOptions.map((t) => [t.tier, t.ilvl, t.reachable])).toEqual([[1, 80, false], [2, 40, true], [3, 1, true]])
    expect(line.choices.length).toBeLessThanOrEqual(4)
  })
})

describe('result', () => {
  it('counts the base implicit swap at its lowest roll and writes PoB item text', () => {
    const c = ctxFor(ring(2, false, ['Fire2', 'Mana1']))
    const s = { ...initialState(c), base: 'Ring D' }
    const r = evaluate(c, s)
    expect(r.notes.join(' ')).toMatch(/Runes, sockets/)
    expect(r.itemText).toMatch(/^Rarity: RARE\n.*\nRing D\nItem Level: 60\nImplicits: 1\n\+2 to Intelligence/m)
    expect(r.itemText).toContain('+16% to Fire Resistance')
    expect(r.requiredItemLevel).toBe(40)
  })
  it('builds a trade link from mapped lines and names the unmapped ones', () => {
    const c = ctxFor(ring(2, false, ['Fire2', 'Mana1']))
    const r = evaluate(c, initialState(c))
    const link = builderTradeLink(r, { [FIRE]: 'pseudo.x', [MANA]: 'explicit.y' }, 'Standard')
    expect(link.url).toMatch(/trade2\/search\/poe2\/Standard\?q=/)
    expect(builderTradeLink(r, {}, 'Standard').url).toBeNull()
  })
})

describe('writing an item back into a PoB code', () => {
  const xml = `<?xml version="1.0"?><PathOfBuilding2><Build/><Items activeItemSet="1"><Item id="1">Rarity: RARE\nOld\nRing A</Item><Item id="2">Rarity: RARE\nOther\nRing A</Item><ItemSet id="1"><Slot name="Ring 1" itemId="1"/><Slot name="Ring 2" itemId="2"/></ItemSet></Items></PathOfBuilding2>`
  it('round-trips and replaces only the named slot', async () => {
    const code = await encodePobExport(xml)
    expect(await decodePobExport(code)).toBe(xml)
    const next = await decodePobExport(await replaceSlotItem(code, 'Ring 1', 'Rarity: RARE\nNew\nRing D\n+1 to Strength'))
    expect(next).toContain('<Slot name="Ring 1" itemId="3"/>')
    expect(next).toContain('<Slot name="Ring 2" itemId="2"/>')
    expect(next).toContain('<Item id="3">\nRarity: RARE\nNew\nRing D\n+1 to Strength\n</Item>')
  })
  it('refuses an empty slot', async () => {
    const code = await encodePobExport(xml.replace('itemId="2"', 'itemId="0"'))
    await expect(replaceSlotItem(code, 'Ring 2', 'Rarity: RARE')).rejects.toThrow(/empty/)
  })
})

describe('on the reference character (real data)', async () => {
  const { readFileSync } = await import('node:fs')
  const { mainPayload, mainTiers } = await import('./helpers/main-build.js')
  const { analyzeCharacter } = await import('../src/analyze.js')
  const { BUILDER_SLOTS } = await import('../src/gear/builder.js')
  const real = new BaseCatalog(JSON.parse(readFileSync(new URL('../../data/generated/bases.json', import.meta.url), 'utf8')))
  const a = await analyzeCharacter(mainPayload(), { tiers: mainTiers })

  it('opens every builder slot with lines, no duplicate groups, and a PoB item text', () => {
    let opened = 0
    for (const slot of BUILDER_SLOTS) {
      const raw = a.items.find((i) => i.slotId === slot.slotId && i.active)
      if (!raw) continue
      const ctx: BuilderContext = { slotId: slot.slotId, equipped: analyzeItem(raw, mainTiers, a.defense), equippedRaw: raw, tiers: mainTiers, catalog: real, defense: a.defense }
      if (builderBlock(ctx)) continue
      opened++
      for (const mode of ['next', 'best'] as const) {
        const s = initialState(ctx)
        const planned = planLines(ctx, { ...s, mode }, mode).lines
        const r = evaluate(ctx, { ...s, mode, lines: planned })
        const groups = r.lines.flatMap((l) => (l.group ? [l.group] : []))
        expect(new Set(groups).size, `${slot.label} ${mode}`).toBe(groups.length)
        expect(r.itemText, slot.label).toMatch(/^Rarity: RARE/)
        for (const l of r.lines) expect(l.choices.length).toBeLessThanOrEqual(4)
        if (mode === 'next') expect(r.lines.filter((l) => l.changed).length).toBeLessThanOrEqual(2)
      }
    }
    expect(opened).toBeGreaterThanOrEqual(5)
  })
})

describe('engine damage change', async () => {
  const { engineDamageChange } = await import('../src/pob/item-edit.js')
  const res = (rows: object[], loadError: string | null = null) => ({ pobVersion: null, pinCommit: null, snapshot: { loadError }, groups: { groups: 1, rows } }) as never
  it('matches rows by group and skill and reports the change', () => {
    const out = engineDamageChange(
      res([{ group: 1, activeSkill: 1, skill: 'Storm Wave', CombinedDPS: 1000 }, { group: 2, activeSkill: 1, skill: 'Idle', TotalDPS: 0 }]),
      res([{ group: 1, activeSkill: 1, skill: 'Storm Wave', CombinedDPS: 1100 }, { group: 2, activeSkill: 1, skill: 'Idle', TotalDPS: 0 }]),
    )
    expect(out.rows).toHaveLength(1)
    expect(out.rows[0]).toMatchObject({ skill: 'Storm Wave', before: 1000, after: 1100 })
    expect(out.rows[0]!.pct).toBeCloseTo(10, 6)
  })
  it('reports a load error and no rows', () => {
    expect(engineDamageChange(res([]), res([], 'bad item')).error).toBe('bad item')
  })
})

describe('engine damage change across an item swap', async () => {
  const { engineDamageChange } = await import('../src/pob/item-edit.js')
  const res = (rows: object[]) => ({ pobVersion: null, pinCommit: null, snapshot: { loadError: null }, groups: { groups: 3, rows } }) as never
  const row = (group: number, activeSkill: number, skill: string, TotalDPS: number) => ({ group, activeSkill, skill, TotalDPS })
  const change = (a: object[], b: object[]) => engineDamageChange(res(a), res(b)).rows

  it('shows a different skill in the same slot as a removal and an addition, never a percentage', () => {
    expect(change([row(1, 1, 'Ember', 100)], [row(1, 1, 'Frost', 400)])).toEqual([
      { skill: 'Ember', before: 100, after: null, pct: null },
      { skill: 'Frost', before: null, after: 400, pct: null },
    ])
  })

  it('keeps a same-skill percentage, an unchanged row, and a skill that moved within its group', () => {
    expect(change([row(1, 1, 'Ember', 100), row(2, 1, 'Still', 50)], [row(1, 2, 'Ember', 125), row(2, 1, 'Still', 50)])).toEqual([
      { skill: 'Ember', before: 100, after: 125, pct: 25 },
      { skill: 'Still', before: 50, after: 50, pct: 0 },
    ])
  })

  it('leaves duplicate names in one group unranked when they cannot be told apart', () => {
    const out = change([row(1, 1, 'Ember', 100), row(1, 2, 'Ember', 300)], [row(1, 1, 'Ember', 300), row(1, 2, 'Ember', 120)])
    expect(out).toEqual([{ skill: 'Ember', before: null, after: null, pct: null, ambiguous: true }])
  })

  it('counts a group PoB dropped with the item as a removal, and claims nothing for one it failed on', () => {
    const dropped = { group: 1, activeSkill: 1, loadError: 'PoB kept no group for this skill' }
    expect(change([row(1, 1, 'Granted', 100)], [dropped])).toEqual([{ skill: 'Granted', before: 100, after: null, pct: null }])
    expect(change([row(1, 1, 'Granted', 100)], [{ ...dropped, loadError: 'attempt to index nil' }])).toEqual([])
  })
})
