/**
 * The game data at the PoB2 commit the oracle fixtures were computed with (`reference/oracle-data-7d6f530`).
 * Tests that compare core against stored PoB numbers read this, so they measure the engine and not a data change.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

export const ORACLE_DATA_COMMIT = '7d6f530cbdab20389ff8bc6ba97a37ac27f74e41'

export function oracleData(file: string): any {
  const path = fileURLToPath(new URL(`../reference/oracle-data-7d6f530/${file}.gz`, import.meta.url))
  return JSON.parse(gunzipSync(readFileSync(path)).toString('utf8'))
}
