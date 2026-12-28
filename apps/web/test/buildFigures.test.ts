/** CHAR-23: the figures on each row of the builds list are what core reads from the code the row opens, so a row never promises a grade its analysis doesn't show. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  BaseCatalog,
  ModTiers,
  PassiveTree,
  SupportCatalog,
  analyzeCharacter,
  damageAxis,
  defenceAxis,
  gearReview,
  headlineDps,
  pobToCharModel,
  type BaseData,
  type ModTierData,
  type PassiveTreeData,
  type PobSkillData,
} from '@poe2/core'
import { describe, expect, it } from 'vitest'
import { BUILD_FIGURES, type BuildFigures } from '@/data/buildFigures'
import { ANALYZABLE_BUILDS } from '@/lib/catalogBuilds'

const data = <T,>(file: string) => JSON.parse(readFileSync(resolve(__dirname, `../../../packages/data/generated/${file}`), 'utf8')) as T
const tiers = new ModTiers(data<ModTierData>('mod-tiers.json'))
const catalog = new SupportCatalog(data<PobSkillData>('pob-skills.json'))
const tree = new PassiveTree(data<PassiveTreeData>('passive-tree.json'))
const bases = new BaseCatalog(data<BaseData>('bases.json'))
const { life } = data<{ life: Record<string, number> }>('monster-stats.json')

/** As the Builds tab reads a code before the browser calculator adds anything (`useDamageAxis`, `useGearReview`). */
async function figures(codePath: string): Promise<BuildFigures> {
  const code = readFileSync(resolve(__dirname, `../public${codePath}`), 'utf8').trim()
  const a = await analyzeCharacter(await pobToCharModel(code), { source: 'pob-export', tiers, catalog, tree, bases, ladder: null })
  const { primary } = a.dps
  const dps = headlineDps(primary)
  const mainSkill = primary?.name ?? a.dps.mainSkill?.exportMain ?? null
  return {
    defence: defenceAxis(a.assessment, a.defense, a.identity.level).letter,
    gear: gearReview({ analysis: a, tiers, skillTypes: primary ? catalog.activeTypes(primary.name) : null }).axis.grade,
    damage: damageAxis({ dps: dps?.value, life })?.letter ?? null,
    mainSkill,
    dotOnly: a.dps.skills.some((s) => s.name === mainSkill && s.isDotOnly),
    dps: dps && Math.round(dps.value),
    hit: Math.round(a.defense.lowestMaximumHit!),
    hitType: a.defense.lowestMaximumHitType!,
  }
}

describe('builds list figures', () => {
  it.each(ANALYZABLE_BUILDS.map((b) => [b.id, b] as const))('%s matches its own analysis', async (id, build) => {
    expect(BUILD_FIGURES[id]).toEqual(await figures(build.pob.codePath))
  })

  it('have a reason for every missing damage grade: the main skill only deals damage over time, or the code names none', () => {
    for (const f of Object.values(BUILD_FIGURES)) expect(f.damage === null).toBe(f.dotOnly || f.mainSkill === null)
  })

  it('cover every listed build and nothing else', () => {
    expect(Object.keys(BUILD_FIGURES).sort()).toEqual(ANALYZABLE_BUILDS.map((b) => b.id).sort())
  })
})
