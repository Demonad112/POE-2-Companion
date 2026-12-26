/** The daily counters' SQL, run on real SQLite: a request over the cap must not write a row. */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { BUMP_SQL } from '../worker/errBeacon'
import { COUNT_CREATE_SQL } from '../worker/shares'

function database() {
  const db = new DatabaseSync(':memory:')
  for (const file of ['0001_shares.sql', '0002_daily_counts.sql']) {
    db.exec(readFileSync(fileURLToPath(new URL(`../migrations/${file}`, import.meta.url)), 'utf8'))
  }
  return db
}

describe.each([
  ['share creates', COUNT_CREATE_SQL, ['2026-12-26']],
  ['named counters', BUMP_SQL, ['2026-12-26', 'pob-link:fetch']],
])('%s', (_, sql, key) => {
  it('counts to one past the cap, then writes nothing', () => {
    const statement = database().prepare(sql)
    const bump = () => (statement.get(...key, 2) as { n: number } | undefined)?.n
    expect([bump(), bump(), bump(), bump(), bump()]).toEqual([1, 2, 3, undefined, undefined])
  })
})
