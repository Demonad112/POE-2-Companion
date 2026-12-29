/**
 * #238: some passives give other stats to one class or ascendancy (PoB PassiveSpec switches the node for the class, then
 * the ascendancy). 12925 is "15% increased chance to Shock" by default and "10% increased Attack Damage" for a Shadow.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { buildCharacterOutline } from '../src/outline/build.js'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { PassiveTree, resolveAllocation } from '../src/tree/index.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}.json`), 'utf8'))
const treeData = gen('passive-tree')
const tree = new PassiveTree(treeData)
const skills = gen('pob-skills')
const data: OffenceData = {
  bases: gen('bases').bases,
  skillLevels: gen('skill-levels').actives,
  exposure: gen('skill-levels').exposure,
  skillTypes: skills.actives,
  supports: skills.supports,
  treeNodes: treeData.nodes,
}

const stats = (id: number, cls?: string) => tree.node(id, cls)!.stats

describe('class-specific passives', () => {
  it('gives each class and ascendancy its own version, and everyone else the default', () => {
    expect(stats(12925)).toEqual(['15% increased chance to Shock'])
    expect(stats(12925, 'Shadow')).toEqual(['10% increased Attack Damage'])
    expect(stats(12925, 'Warrior')).toEqual(['15% increased chance to Shock'])
  })

  it('finds the base class behind an ascendancy name, which is all a model carries', () => {
    // 1755 adds a minion line for the Witch; a Lich is a Witch.
    expect(stats(1755, 'Lich')).toContain('Minions deal 8% increased Damage')
    expect(stats(1755, 'Witch')).toContain('Minions deal 8% increased Damage')
  })

  it('names the version the class gets, as PoB does', () => {
    expect(tree.node(3823)!.name).toBe('Elemental Force')
    expect(tree.node(3823, 'Witch')!.name).toBe('Power of the Dead')
    expect(tree.node(3823, 'Lich')!.name).toBe('Power of the Dead')
    expect(tree.node(3823, 'Warrior')!.name).toBe('Elemental Force')
  })

  it('lists an Abyssal Lich\'s own ascendancy notables, and a plain Lich\'s', async () => {
    const id = Object.entries(treeData.nodes as Record<string, { n: string; a?: string }>).find(([, n]) => n.n === 'Price of Power' && n.a)![0]
    const notables = async (ascendClassName: string) => {
      // Cloned: decoded codes are cached and shared.
      const snap = structuredClone(await readPobSnapshotFromCode(readFileSync(here('./reference/pob2-crossbow/code.txt'), 'utf8').trim()))
      snap.build.className = 'Witch'
      snap.build.ascendClassName = ascendClassName
      snap.tree.specs[0]!.nodes.push(Number(id))
      return buildCharacterOutline(snap, { box: 'pob', tree }).tree.ascendancyNodes.map((f) => f.value)
    }
    expect(await notables('Abyssal Lich')).toEqual(['Steward of Kulemak'])
    expect(await notables('Lich')).toEqual(['Price of Power'])
  })

  it('resolves a whole allocation for the class', () => {
    const allocation = { live: [12925], main: [12925], set1: [], set2: [], set3: [] }
    expect(resolveAllocation(tree, allocation as never, 'Shadow').live[0]!.stats).toEqual(['10% increased Attack Damage'])
  })

  it('reads a Shadow code\'s passives as PoB does: no extra lightning, and the attack damage', async () => {
    const snap = await readPobSnapshotFromCode(readFileSync(here('./reference/pob2-1-0/code.txt'), 'utf8').trim())
    const mods = buildSkillInputs(snap, data).find((s) => s.input)!.input!.mods.map((m) => m.text)
    expect(mods).not.toContain('Gain 5% of Damage as Extra Lightning Damage')
    expect(mods).toContain('10% increased Attack Damage')
  })
})
