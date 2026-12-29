import type { Mechanic } from '@/lib/types'

/** The mechanics with a sub-tree on /atlas, in the order its picker shows them. */
export const MECHANICS: readonly Mechanic[] = ['abyss', 'breach', 'expedition', 'ritual', 'delirium']

/** A link that opens the Atlas page on one mechanic's nodes. */
export const atlasMechanicHref = (mechanic: Mechanic): string => `/atlas?mechanic=${mechanic}`

/** The mechanic a link asked for, or null. */
export const readMechanic = (query: Pick<URLSearchParams, 'get'>): Mechanic | null =>
  MECHANICS.find((m) => m === query.get('mechanic')) ?? null
