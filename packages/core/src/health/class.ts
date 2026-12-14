/**
 * Which base class a character belongs to, from the name in `model.class`: an ascendancy, or the base class itself
 * before one is chosen. The pairs are the `classes` table of `packages/data/generated/passive-tree.json` (PoB2's
 * `TreeData/<treeName>/tree.json` at the commit in `version.json`), in its order. Core does no I/O, so the table is
 * written out here; `test/class-table.test.ts` fails when it drifts from the data. A name not listed is null, never a guess.
 */

const ASCENDANCIES = {
  witch: ['Infernalist', 'Blood Mage', 'Lich', 'Abyssal Lich'],
  ranger: ['Deadeye', 'Pathfinder'],
  duelist: ['Master at Arms', 'Knight'],
  shadow: ['Assassin', 'Infiltrator'],
  warrior: ['Titan', 'Warbringer', 'Smith of Kitava'],
  sorceress: ['Stormweaver', 'Chronomancer', 'Disciple of Varashta'],
  huntress: ['Amazon', 'Spirit Walker', 'Ritualist'],
  mercenary: ['Tactician', 'Witchhunter', 'Gemling Legionnaire'],
  monk: ['Martial Artist', 'Invoker', 'Acolyte of Chayula'],
  druid: ['Oracle', 'Shaman'],
} as const

/** Each base class with its ascendancies, for checking against the tree data. */
export const CLASS_ASCENDANCIES: Readonly<Record<BaseClass, readonly string[]>> = ASCENDANCIES

export type BaseClass = keyof typeof ASCENDANCIES

export const BASE_CLASSES = Object.keys(ASCENDANCIES) as BaseClass[]

export function baseClassOf(className: string | null | undefined): BaseClass | null {
  if (!className) return null
  const wanted = className.toLowerCase()
  return BASE_CLASSES.find((base) => base === wanted || ASCENDANCIES[base].some((a) => a.toLowerCase() === wanted)) ?? null
}
