/**
 * The Character page's reference slot (B5): one build kept beside your own character, to inspect without touching it.
 *
 * It lives in `sessionStorage` under its own key, in a versioned envelope, so it lasts for this tab only and never
 * shares a key, a reducer or a cache with the personal character (history, recents, notes, targets, item plans all
 * stay in `localStorage` and are never read or written here). Every call is best-effort and returns a typed result;
 * nothing here navigates, logs the code, or falls back to personal storage.
 *
 * The raw PoB code never goes into a URL: the page opens the slot with `#slot=reference`.
 */

import { looksLikePobCode, pobSiteLink } from '@poe2/core'
import { CUT_OFF_CODE } from './pasteText'

export const REFERENCE_KEY = 'poe2c.character.reference.v1'

/**
 * Real 1.0 codes are 11–13 KB (`packages/core/test/reference`); this leaves about 5× headroom for big item sets.
 * The decoded XML is capped too, so a small code that inflates into a huge document is refused before parsing.
 */
export const MAX_REFERENCE_CODE_CHARS = 64_000
export const MAX_REFERENCE_XML_BYTES = 4_000_000
const MAX_TEXT = 200

export interface ReferenceBuild {
  schemaVersion: 1
  id: string
  title: string
  creator: string | null
  guideUrl: string | null
  source: 'catalog' | 'manual'
  patch: string | null
  pobCode: string
  /** ISO timestamp. */
  createdAt: string
}

export type ReferenceError = 'storage-unavailable' | 'invalid-schema' | 'invalid-code' | 'cut-off' | 'too-large' | 'unsupported-format'
export type SlotResult = { ok: true; reference: ReferenceBuild | null } | { ok: false; error: ReferenceError }
export type CharacterMode = 'personal' | 'reference' | 'compare'

/** What each failure tells the reader, in plain words. */
export const REFERENCE_ERROR_TEXT: Record<ReferenceError, string> = {
  'storage-unavailable': 'This browser is blocking session storage, so a build cannot be kept here. Your own character is unchanged.',
  'invalid-schema': 'The saved build could not be read. Close it and paste the code again.',
  'invalid-code': 'That does not look like a PoB2 code. Copy the whole code from Path of Building or the build page and paste it again.',
  'cut-off': CUT_OFF_CODE,
  'too-large': 'That code is larger than any real build, so it was not loaded.',
  'unsupported-format': 'That is not a raw PoB2 code. Open the link, copy its PoB code, and paste the code instead.',
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** This tab's session storage, or null where the browser blocks it (reading the property can throw). */
export function sessionStore(): Store | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

const text = (v: unknown, max = MAX_TEXT): v is string => typeof v === 'string' && v.length > 0 && v.length <= max
const textOrNull = (v: unknown): v is string | null => v === null || text(v)
const httpsOrNull = (v: unknown): boolean => v === null || (text(v, 500) && /^https:\/\//.test(v))

/** The code as it will be stored: surrounding whitespace dropped, nothing else changed. */
export const normaliseCode = (code: string): string => code.trim()

/** Size and format checks on a raw code, before anything decodes it. */
export function checkCodeShape(code: unknown): ReferenceError | null {
  if (typeof code !== 'string') return 'invalid-code'
  const c = normaliseCode(code)
  if (c.length > MAX_REFERENCE_CODE_CHARS) return 'too-large'
  if (pobSiteLink(c) || /^https?:\/\//i.test(c)) return 'unsupported-format'
  return looksLikePobCode(c) ? null : 'invalid-code'
}

/** The envelope checks: every field typed and bounded, and the code shaped like a PoB2 code. */
function checkEnvelope(v: unknown): ReferenceError | null {
  if (typeof v !== 'object' || v === null) return 'invalid-schema'
  const r = v as Record<string, unknown>
  if (r.schemaVersion !== 1) return typeof r.schemaVersion === 'number' ? 'unsupported-format' : 'invalid-schema'
  if (!text(r.id) || !text(r.title) || !textOrNull(r.creator) || !httpsOrNull(r.guideUrl) || !textOrNull(r.patch)) return 'invalid-schema'
  if (r.source !== 'catalog' && r.source !== 'manual') return 'invalid-schema'
  if (!text(r.createdAt, 40) || Number.isNaN(Date.parse(r.createdAt))) return 'invalid-schema'
  return checkCodeShape(r.pobCode)
}

export function readReference(store: Store | null = sessionStore()): SlotResult {
  if (!store) return { ok: false, error: 'storage-unavailable' }
  let raw: string | null
  try {
    raw = store.getItem(REFERENCE_KEY)
  } catch {
    return { ok: false, error: 'storage-unavailable' }
  }
  if (raw === null) return { ok: true, reference: null }
  if (raw.length > MAX_REFERENCE_CODE_CHARS + 4 * MAX_TEXT + 1_000) return { ok: false, error: 'too-large' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'invalid-schema' }
  }
  const bad = checkEnvelope(parsed)
  return bad ? { ok: false, error: bad } : { ok: true, reference: parsed as ReferenceBuild }
}

/**
 * Stores `candidate` as the reference. It is checked first, so a bad candidate leaves the previous reference (and
 * everything else) as it was; one `setItem` replaces the old envelope in a single step.
 */
export function writeReference(candidate: ReferenceBuild, store: Store | null = sessionStore()): SlotResult {
  const next = { ...candidate, pobCode: typeof candidate.pobCode === 'string' ? normaliseCode(candidate.pobCode) : candidate.pobCode }
  const bad = checkEnvelope(next)
  if (bad) return { ok: false, error: bad }
  if (!store) return { ok: false, error: 'storage-unavailable' }
  try {
    store.setItem(REFERENCE_KEY, JSON.stringify(next))
  } catch {
    return { ok: false, error: 'storage-unavailable' }
  }
  return { ok: true, reference: next }
}

export function clearReference(store: Store | null = sessionStore()): SlotResult {
  if (!store) return { ok: false, error: 'storage-unavailable' }
  try {
    store.removeItem(REFERENCE_KEY)
  } catch {
    return { ok: false, error: 'storage-unavailable' }
  }
  return { ok: true, reference: null }
}

/** What a loaded build is called: a listed build keeps its name from the list, a pasted one uses the name in its code. */
export function referenceName(ref: Pick<ReferenceBuild, 'source' | 'title'>, decodedName?: string | null): string {
  return ref.source === 'catalog' ? ref.title : decodedName || ref.title
}

/** A manual paste as a reference record. The title is a placeholder until the decoded build names itself. */
export function manualReference(code: string, now: Date = new Date()): ReferenceBuild {
  return {
    schemaVersion: 1,
    id: `manual-${now.getTime().toString(36)}`,
    title: 'Pasted build',
    creator: null,
    guideUrl: null,
    source: 'manual',
    patch: null,
    pobCode: normaliseCode(code),
    createdAt: now.toISOString(),
  }
}

const toStandardBase64 = (code: string) => {
  const c = code.replace(/^\?+|\?+$/g, '').replace(/[\r\n\t]+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  return c + '='.repeat((4 - (c.length % 4)) % 4)
}

/**
 * Inflates the code with a hard cap on the output, so an oversize document is refused while it streams instead of
 * being held whole. Returns null when the decoded build is a PoB document within the cap. Where the browser has no
 * `DecompressionStream` the full decoder's own errors still apply.
 */
export async function checkDecodedSize(code: string, maxBytes: number = MAX_REFERENCE_XML_BYTES): Promise<ReferenceError | null> {
  const shape = checkCodeShape(code)
  if (shape) return shape
  if (typeof DecompressionStream !== 'function') return null
  let bytes: Uint8Array
  try {
    const bin = atob(toStandardBase64(normaliseCode(code)))
    bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
  } catch {
    return 'cut-off'
  }
  const gzip = bytes[0] === 0x1f && bytes[1] === 0x8b
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream(gzip ? 'gzip' : 'deflate')).getReader()
  let total = 0
  let head = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        void reader.cancel().catch(() => {})
        return 'too-large'
      }
      if (head.length < 4096) head += new TextDecoder().decode(value.subarray(0, 4096))
    }
  } catch {
    return 'cut-off'
  }
  return head.includes('<PathOfBuilding') ? null : 'unsupported-format'
}
