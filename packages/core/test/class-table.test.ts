import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BASE_CLASSES, CLASS_ASCENDANCIES, baseClassOf } from '../src/health/class.js'

const tree = JSON.parse(readFileSync(new URL('../../data/generated/passive-tree.json', import.meta.url), 'utf8')) as {
  classes: { name: string; ascendancies: string[] }[]
}

describe('class table follows passive-tree.json classes', () => {
  it('has exactly the tree classes, in tree order, with the same ascendancies', () => {
    const fromTree = tree.classes.map((c) => [c.name.toLowerCase(), c.ascendancies] as const)
    const fromTable = BASE_CLASSES.map((b) => [b, [...CLASS_ASCENDANCIES[b]]] as const)
    expect(fromTable).toEqual(fromTree)
  })

  it('maps every 1.0 ascendancy back to its base class', () => {
    expect(['Master at Arms', 'Knight', 'Assassin', 'Infiltrator', 'Duelist', 'Shadow'].map(baseClassOf)).toEqual([
      'duelist', 'duelist', 'shadow', 'shadow', 'duelist', 'shadow',
    ])
  })
})
