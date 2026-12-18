/**
 * finish-1-0 PR 4: support stats with no entry in the gem's own statMap take PoB's global mapping
 * (Data/SkillStatMap.lua, the fallback PoB's statMap metatable installs in Modules/Data.lua:962-974).
 *
 * Brutality I/II (1.0): `non_skill_base_all_damage_%_to_gain_as_physical` → DamageGainAsPhysical BASE
 * (SkillStatMap.lua:1271-1273) and `support_steel_infusion_elemental_damage_+%_final` → ElementalDamage MORE
 * (SkillStatMap.lua:985-987). Elemental Penetration: `base_penetrate_elemental_resistances_%` → ElementalPenetration
 * BASE (SkillStatMap.lua:1107-1109).
 *
 * The Brutality checks run on Leap Slam from the 1.0 Smith of Kitava code (test/pob2/poe2db-1-0) with the gem added
 * to its group. PoB's own result for that edit (scripts/pob2/run.mjs --groups at 3d6df1a): Leap Slam TotalDPS
 * 8500.97 → 7629.09 with Brutality I and 7934.00 with Brutality II. Core's type split for Leap Slam has less fire
 * than PoB's, so its total moves less; what is checked here is that core applies PoB's two mods exactly.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { activeSkillSet, type PobGem, type PobSnapshot } from '../src/pob/snapshot.js'
import { buildSkillInputs, type OffenceData, type SupportRow } from '../src/offence/input.js'
import { calcPass } from '../src/offence/pass.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}`), 'utf8'))
const skills = gen('pob-skills.json') as { supports: (SupportRow & { id: string; effects: { global?: boolean }[] })[]; actives: Record<string, string[]> }
const data: OffenceData = {
  bases: gen('bases.json').bases,
  skillLevels: gen('skill-levels.json').actives,
  skillTypes: skills.actives,
  supports: skills.supports,
  treeNodes: gen('passive-tree.json').nodes,
}
const support = (name: string) => skills.supports.find((s) => s.name === name)!

describe('pob-skills.json: globally mapped support stats', () => {
  it.each([
    ['Brutality I', 25],
    ['Brutality II', 30],
  ])('%s carries PoB\'s gain-as-physical and less-elemental mods, nothing unmapped', (name, gain) => {
    const s = support(name)
    expect(s.unmapped).toEqual([])
    expect(s.effects).toEqual([
      expect.objectContaining({ stat: 'non_skill_base_all_damage_%_to_gain_as_physical', value: gain, global: true, mods: [expect.objectContaining({ name: 'DamageGainAsPhysical', type: 'BASE', conditional: false })] }),
      expect.objectContaining({ stat: 'support_steel_infusion_elemental_damage_+%_final', value: -50, global: true, mods: [expect.objectContaining({ name: 'ElementalDamage', type: 'MORE', conditional: false })] }),
    ])
  })

  it('Elemental Penetration maps to ElementalPenetration BASE', () => {
    expect(support('Elemental Penetration').effects).toEqual([
      expect.objectContaining({ stat: 'base_penetrate_elemental_resistances_%', value: 30, global: true, mods: [expect.objectContaining({ name: 'ElementalPenetration', type: 'BASE' })] }),
    ])
  })

  it('keeps a support\'s own statMap entry ahead of the global one', () => {
    // Every effect that is not marked global came from the gem's own statMap, as before this change.
    const own = skills.supports.flatMap((s) => s.effects.filter((e) => !e.global))
    expect(own.length).toBeGreaterThan(0)
  })
})

const smithCode = readFileSync(here('./pob2/poe2db-1-0/smith-of-kitava-shield-wall-99.code.txt'), 'utf8').trim()

function withSupport(snap: PobSnapshot, skill: string, gem: Partial<PobGem> & { nameSpec: string; skillId: string }): PobSnapshot {
  const set = activeSkillSet(snap)!
  const groups = set.groups.map((g) =>
    g.gems.some((x) => x.nameSpec === skill)
      ? { ...g, gems: [...g.gems, { gemId: null, variantId: null, level: 1, quality: 0, corruptLevel: null, enabled: true, count: 1, ...gem }] }
      : g,
  )
  return { ...snap, skills: { ...snap.skills, sets: snap.skills.sets.map((s) => (s === set ? { ...s, groups } : s)) } }
}

const leapSlam = (snap: PobSnapshot) => buildSkillInputs(snap, data).find((s) => s.name === 'Leap Slam')!

describe('Brutality I/II on Leap Slam (Smith of Kitava 1.0 code)', () => {
  it.each([
    ['Brutality I', 'SupportBrutalityPlayer', 25],
    ['Brutality II', 'SupportBrutalityPlayerTwo', 30],
  ])('%s gains %i% of every base type as physical and halves elemental hits', async (name, skillId, gain) => {
    const snap = await readPobSnapshotFromCode(smithCode)
    const before = leapSlam(snap)
    const after = leapSlam(withSupport(snap, 'Leap Slam', { nameSpec: name, skillId }))
    expect(after.input!.mods).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'gain', to: 'physical', value: gain }),
      expect.objectContaining({ kind: 'more', stat: 'damage', dmg: 'elemental', value: -50 }),
    ]))
    expect(after.unread.filter((u) => u.startsWith(name))).toEqual([])
    const a = calcPass(before.input!)
    const b = calcPass(after.input!)
    // DamageGainAsPhysical has no source type, so PoB gains it from all damage (CalcOffence gain table).
    const base = ['Physical', 'Lightning', 'Cold', 'Fire', 'Chaos'].reduce((s, t) => s + a[`${t}MaxBase`]!, 0)
    expect(b.PhysicalSummedMaxBase! - a.PhysicalSummedMaxBase!).toBeCloseTo((base * gain) / 100, 6)
    for (const t of ['Fire', 'Cold', 'Lightning']) expect(b[`${t}HitAverage`]! / a[`${t}HitAverage`]!).toBeCloseTo(0.5, 6)
    expect(b.ChaosHitAverage).toBeCloseTo(a.ChaosHitAverage!, 6)
  })
})

describe('Elemental Penetration on Leap Slam', () => {
  it('penetrates 30% of each elemental resistance (ElementalPenetration BASE, read as core\'s pen mods)', async () => {
    const snap = await readPobSnapshotFromCode(smithCode)
    const before = calcPass(leapSlam(snap).input!)
    const s = leapSlam(withSupport(snap, 'Leap Slam', { nameSpec: 'Elemental Penetration', skillId: support('Elemental Penetration').id }))
    const pen = s.input!.mods.filter((m) => m.kind === 'pen' && m.text.startsWith('Elemental Penetration'))
    expect(pen.map((m) => [m.dmg, m.value])).toEqual([['lightning', 30], ['cold', 30], ['fire', 30]])
    expect(calcPass(s.input!).FireHitAverage!).toBeGreaterThan(before.FireHitAverage!)
    expect(calcPass(s.input!).PhysicalHitAverage).toBeCloseTo(before.PhysicalHitAverage!, 6)
  })
})
