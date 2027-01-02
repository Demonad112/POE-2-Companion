/**
 * Writing an edited item back into a Path of Building code, so the PoB engine can calculate the edited character.
 *
 * The engine only accepts a whole code (`pob/engine.ts`), so "what does this item do to my damage" means: decode the
 * code to XML, replace the `<Item>` body of one slot, encode it again. PoB reads an item from its text lines, so the
 * replacement needs no mod ids, only the lines as the game prints them.
 *
 * Pure and dependency-free like `export.ts`: the browser deflates through `CompressionStream`, Node through `zlib`.
 */

import { decodePobExport } from './export.js'
import type { PobEngineGroupRow, PobEngineResult } from './engine.js'

/** The slot names PoB writes in `<ItemSet><Slot name=…>` for the slots the item builder edits. */
export type PobSlotName = 'Helmet' | 'Body Armour' | 'Gloves' | 'Boots' | 'Belt' | 'Amulet' | 'Ring 1' | 'Ring 2'

export class PobEditError extends Error {
  override name = 'PobEditError'
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream === 'function') {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
  }
  const { deflateSync } = await import('node:zlib')
  return new Uint8Array(deflateSync(bytes))
}

/** The inverse of `decodePobExport`: PoB's own code shape (zlib, URL-safe base64). */
export async function encodePobExport(xml: string): Promise<string> {
  const packed = await deflate(new TextEncoder().encode(xml))
  return bytesToBase64(packed).replace(/\+/g, '-').replace(/\//g, '_')
}

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** `<Item id="N">` elements, with the body span so one can be swapped without touching the rest of the document. */
const ITEM_RE = /<Item\b([^>]*)>([\s\S]*?)<\/Item>/g

/**
 * The code with the item in `slotName` replaced by `itemText` (PoB item text: `Rarity:` line first).
 *
 * The slot's `<Item>` is rewritten in place and any `<ModRange>` children are dropped, because the text carries
 * resolved values. Throws `PobEditError` when the slot is empty or the code has no such item, never edits another slot.
 * An item shared by two slots (the same id in both) is replaced for the named slot only: a new item id is added.
 */
export async function replaceSlotItem(code: string, slotName: PobSlotName, itemText: string): Promise<string> {
  const xml = await decodePobExport(code)
  // The active item set's slot, as PoB reads it: <ItemSet id=… activeItemSet on <Items>.
  const itemsOpen = /<Items\b([^>]*)>/.exec(xml)
  const activeSet = itemsOpen ? /activeItemSet="(\d+)"/.exec(itemsOpen[1]!)?.[1] : undefined
  const setRe = /<ItemSet\b([^>]*)>([\s\S]*?)<\/ItemSet>/g
  let slotItemId: number | null = null
  let slotMatch: { index: number; length: number; replaceWith: (id: number) => string } | null = null
  const sets = [...xml.matchAll(setRe)]
  const chosen = sets.find((s) => activeSet !== undefined && new RegExp(`\\bid="${activeSet}"`).test(s[1]!)) ?? sets[0]
  if (!chosen) throw new PobEditError('The code has no item set.')
  const slotRe = new RegExp(`<Slot\\b[^>]*\\bname="${slotName}"[^>]*>`)
  const slot = slotRe.exec(chosen[0])
  if (!slot) throw new PobEditError(`The code has no ${slotName} slot.`)
  const id = /\bitemId="(\d+)"/.exec(slot[0])?.[1]
  slotItemId = id ? Number(id) : null
  if (slotItemId === null || slotItemId === 0) throw new PobEditError(`The ${slotName} slot is empty in the code.`)
  const slotStart = chosen.index! + slot.index
  slotMatch = {
    index: slotStart,
    length: slot[0].length,
    replaceWith: (newId) => slot[0].replace(/\bitemId="\d+"/, `itemId="${newId}"`),
  }

  const items = [...xml.matchAll(ITEM_RE)]
  const maxId = Math.max(0, ...items.map((m) => Number(/\bid="(\d+)"/.exec(m[1]!)?.[1] ?? 0)))
  if (!items.some((m) => Number(/\bid="(\d+)"/.exec(m[1]!)?.[1]) === slotItemId)) {
    throw new PobEditError(`The code's ${slotName} item (id ${slotItemId}) is missing.`)
  }
  // A fresh id, so a code that points two slots at one item is not edited twice. The old item stays in the list.
  const newId = maxId + 1
  const newItem = `<Item id="${newId}">\n${escapeXml(itemText.trim())}\n</Item>`
  const lastItem = items[items.length - 1]!
  const insertAt = lastItem.index! + lastItem[0].length

  // Apply the later edit first so earlier offsets stay valid.
  const edits = [
    { at: insertAt, remove: 0, text: `\n${newItem}` },
    { at: slotMatch.index, remove: slotMatch.length, text: slotMatch.replaceWith(newId) },
  ].sort((a, b) => b.at - a.at)
  let out = xml
  for (const e of edits) out = out.slice(0, e.at) + e.text + out.slice(e.at + e.remove)
  return encodePobExport(out)
}

export interface DamageChange {
  skill: string
  /** Null: the skill wasn't there before (an addition), or which figure is its own is unknown (`ambiguous`). */
  before: number | null
  /** Null: the skill is gone (a removal), or `ambiguous`. */
  after: number | null
  /** Percent change; null when `before` is 0, or either side is null. */
  pct: number | null
  /** Several skills of this name in one group, with figures that can't be paired. */
  ambiguous?: true
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** One row's damage as PoB reports it: combined hit and damage over time. */
function rowDamage(row: PobEngineGroupRow): number {
  if (finite(row.CombinedDPS)) return row.CombinedDPS
  return (finite(row.TotalDPS) ? row.TotalDPS : 0) + (finite(row.TotalDotDPS) ? row.TotalDotDPS : 0)
}

/**
 * Damage per skill before and after an item edit, both from the engine (never one from the code and one from the engine).
 * Rows are matched by skill group and active skill; a row with no damage on either side is left out. Largest skill first.
 * `error` is set when the edited code did not load in PoB, and then there are no rows.
 */
export function engineDamageChange(before: PobEngineResult, after: PobEngineResult): { rows: DamageChange[]; error: string | null } {
  if (after.snapshot.loadError) return { rows: [], error: after.snapshot.loadError }
  if (before.snapshot.loadError) return { rows: [], error: before.snapshot.loadError }
  const usable = (r: PobEngineGroupRow) => !r.loadError && r.enabled !== false && typeof r.skill === 'string' && r.skill !== '' && r.skill !== '?'
  // A skill is itself within its group: the engine's rows carry no stable skill id, and an item can grant another
  // skill in the same place.
  const byIdentity = (res: PobEngineResult) => {
    const out = new Map<string, PobEngineGroupRow[]>()
    for (const r of res.groups.rows.filter(usable)) {
      const key = `${r.group}:${r.skill}`
      out.set(key, [...(out.get(key) ?? []), r])
    }
    return out
  }
  // A group PoB failed on says nothing about its skills. One it no longer keeps is the item's grant gone.
  const failed = new Set(after.groups.rows.filter((r) => r.loadError && !r.loadError.startsWith('PoB kept no group')).map((r) => r.group))
  const was = byIdentity(before)
  const now = byIdentity(after)
  const rows: DamageChange[] = []
  for (const key of new Set([...was.keys(), ...now.keys()])) {
    const a = was.get(key) ?? []
    const b = now.get(key) ?? []
    const { group, skill } = (a[0] ?? b[0])!
    if (failed.has(group)) continue
    const damage = [...a, ...b].map(rowDamage)
    if (!damage.some((d) => d > 0)) continue
    if (a.length > 1 || b.length > 1) {
      // Several of one name: only an identical set of figures can be read without guessing which is which.
      const values = (l: PobEngineGroupRow[]) => l.map(rowDamage).sort((x, y) => x - y)
      if (values(a).join() === values(b).join()) for (const v of values(a)) rows.push({ skill: skill!, before: v, after: v, pct: v > 0 ? 0 : null })
      else rows.push({ skill: skill!, before: null, after: null, pct: null, ambiguous: true })
      continue
    }
    const x = a[0] ? rowDamage(a[0]) : null
    const y = b[0] ? rowDamage(b[0]) : null
    // A new or lost skill with no damage is nothing to show.
    if (!((x ?? 0) > 0) && !((y ?? 0) > 0)) continue
    rows.push({ skill: skill!, before: x, after: y, pct: x !== null && y !== null && x > 0 ? ((y - x) / x) * 100 : null })
  }
  // Additions, removals and unpaired names first: the page shows only the first few rows.
  const replaced = (r: DamageChange) => Number(r.before === null || r.after === null)
  rows.sort((a, b) => replaced(b) - replaced(a) || (b.before ?? 0) - (a.before ?? 0) || a.skill.localeCompare(b.skill))
  return { rows, error: null }
}
