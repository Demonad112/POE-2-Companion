/**
 * Which base class a character belongs to, from the name in `model.class`: an ascendancy, or the base class itself
 * before one is chosen. The pairs are the `classes` table of PoB2's `TreeData/0_5/tree.json` at the commit in
 * `packages/data/generated/version.json`. A name not listed here is null, never a guess.
 */

const ASCENDANCIES = {
  ranger: ['Deadeye', 'Pathfinder'],
  huntress: ['Amazon', 'Spirit Walker', 'Ritualist'],
  warrior: ['Titan', 'Warbringer', 'Smith of Kitava'],
  mercenary: ['Tactician', 'Witchhunter', 'Gemling Legionnaire'],
  druid: ['Oracle', 'Shaman'],
  witch: ['Infernalist', 'Blood Mage', 'Lich', 'Abyssal Lich'],
  sorceress: ['Stormweaver', 'Chronomancer', 'Disciple of Varashta'],
  monk: ['Martial Artist', 'Invoker', 'Acolyte of Chayula'],
} as const

export type BaseClass = keyof typeof ASCENDANCIES

export const BASE_CLASSES = Object.keys(ASCENDANCIES) as BaseClass[]

export function baseClassOf(className: string | null | undefined): BaseClass | null {
  if (!className) return null
  const wanted = className.toLowerCase()
  return BASE_CLASSES.find((base) => base === wanted || ASCENDANCIES[base].some((a) => a.toLowerCase() === wanted)) ?? null
}
