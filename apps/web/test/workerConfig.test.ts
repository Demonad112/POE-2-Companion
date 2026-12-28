/** wrangler.jsonc: what the logs keep, and the daily caps against the D1 write allowance. */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const config = JSON.parse(readFileSync(fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)), 'utf8').replace(/^\s*\/\/.*$/gm, ''))

describe('wrangler.jsonc', () => {
  // An invocation log holds the caller's IP, city, postal code and full URL; the Worker's own log lines hold none.
  // A trace holds the path, city and user agent. Off is written out: Cloudflare plans to make `enabled` turn traces on.
  it.each([
    ['production', config],
    ['previews', config.previews],
  ])('%s keeps no invocation logs, traces or query strings', (_, block) => {
    expect(block.observability).toEqual({ enabled: true, redact_query_string: true, logs: { enabled: true, invocation_logs: false }, traces: { enabled: false } })
  })

  // D1 counts index entries as rows written. A new share with a card preview: counter 1, share 3, preview 3.
  // An accepted error beacon: total 1, pair 1. An uncached link read: 1.
  it('cannot spend the free plan’s 100k D1 rows a day with every cap maxed', () => {
    const v = config.vars
    expect(Number(v.SHARE_DAILY_CAP) * 7 + Number(v.ERR_DAILY_CAP) * 2 + Number(v.POB_LINK_DAILY_CAP)).toBeLessThan(100_000)
  })
})
