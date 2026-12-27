/**
 * The one "what is next" rule for the Campaign, shared by Home, Campaign, the Reliquary and the companion. Pure, and it
 * takes ids only, so no guide text or card data comes with it.
 */

/** The reward steps with no card. `test/campaignNext.test.ts` holds them to the guide. */
export const BENCH_IDS = ['campaign-a1-salvaging-bench', 'campaign-act3-reforge-bench'] as const

/** `campaign-a2-kabala` is Act 2. The one kept 0.x id is spelled `campaign-act3-…`. */
export const actOf = (id: string): number => Number(/^campaign-a(?:ct)?([1-6])-/.exec(id)?.[1] ?? 1)
export const isBench = (id: string): boolean => (BENCH_IDS as readonly string[]).includes(id)

export interface CampaignNext {
  /** The act the player is in: the furthest one with a tick, or the one after it once its cards are all claimed. */
  now: number
  /** The first open card in this act, else the first missed step. Null when nothing is left. */
  nextId: string | null
  /** Open steps from earlier acts, in play order. */
  missedIds: string[]
}

/** `ids` are the reward steps in play order. A bench never holds an act back, and is never next ahead of a card there. */
export function campaignNext(ids: readonly string[], done: ReadonlySet<string>): CampaignNext {
  const last = Math.max(1, ...ids.map(actOf))
  let now = Math.max(1, ...ids.filter((id) => done.has(id)).map(actOf))
  while (now < last && ids.every((id) => actOf(id) !== now || isBench(id) || done.has(id))) now++
  const open = ids.filter((id) => !done.has(id))
  const missedIds = open.filter((id) => actOf(id) < now)
  const card = open.find((id) => actOf(id) === now && !isBench(id))
  return { now, nextId: card ?? missedIds[0] ?? open.find((id) => actOf(id) === now) ?? null, missedIds }
}
