/**
 * Fetch Path of Exile 2's trade stat listing from the official GGG trade2 API
 * and rewrite packages/data/trade2-stats.json in the existing snapshot shape.
 *
 * One HTTP request with a descriptive User-Agent (no personal data).
 *
 * Usage: node packages/data/scripts/fetch-trade2-stats.mjs
 */

import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SOURCE = 'https://www.pathofexile.com/api/trade2/data/stats'
const PATCH = '1.0.0'
const USER_AGENT = 'POE-2-Companion/1.0 (https://github.com/Demonad112/POE-2-Companion; trade2-stats snapshot)'

const here = dirname(fileURLToPath(import.meta.url))
const outPath = join(here, '..', 'trade2-stats.json')

const res = await fetch(SOURCE, {
  headers: {
    Accept: 'application/json',
    'User-Agent': USER_AGENT,
  },
})

if (!res.ok) {
  console.error(`Failed to fetch ${SOURCE}: HTTP ${res.status} ${res.statusText}`)
  process.exit(1)
}

const payload = await res.json()
if (!Array.isArray(payload?.result)) {
  console.error('Unexpected trade2 stats response shape: missing result array')
  process.exit(1)
}

const entries = []
for (const group of payload.result) {
  const groupLabel = typeof group?.label === 'string' ? group.label : ''
  const groupEntries = Array.isArray(group?.entries) ? group.entries : []
  for (const item of groupEntries) {
    if (typeof item?.id !== 'string' || typeof item?.text !== 'string') continue
    entries.push({
      id: item.id,
      text: item.text,
      type: typeof item.type === 'string' ? item.type : group?.id ?? '',
      group: groupLabel,
    })
  }
}

if (entries.length === 0) {
  console.error('fetch-trade2-stats: no entries returned; refusing to overwrite the snapshot')
  process.exit(1)
}

const snapshot = {
  patch: PATCH,
  fetchedAt: new Date().toISOString(),
  source: SOURCE,
  entries,
}

writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + '\n')
console.log(`source    ${SOURCE}`)
console.log(`patch     ${PATCH}`)
console.log(`fetchedAt ${snapshot.fetchedAt}`)
console.log(`entries   ${entries.length}`)
console.log(`written   ${outPath}`)
