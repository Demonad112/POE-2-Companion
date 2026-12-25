import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const lock = JSON.parse(readFileSync(resolve('pob-calc.lock.json'), 'utf8')) as { sha256: string | null; pinCommit: string }
const data = JSON.parse(readFileSync(resolve('../../packages/data/generated/version.json'), 'utf8')) as { pobCommit: string }

/** Same condition as POB_CALC_AVAILABLE in src/lib/pobEngineBrowser.ts: a pinned release (sha256) or a local engine. */
export const engineShipped = lock.sha256 !== null || process.env.NEXT_PUBLIC_POB_CALC_LOCAL === '1'
/** Same condition as engineMatchesData in src/lib/pobEngineBrowser.ts: the engine runs the data's PoB2 commit. */
export const engineMatchesData = lock.pinCommit === data.pobCommit
