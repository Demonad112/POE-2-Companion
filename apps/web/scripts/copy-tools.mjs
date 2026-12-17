/**
 * Copy the poe.ninja hand-off userscript (NI1 phase 2) into public/tools/ so the static export serves it: opening
 * /tools/poe2-companion.user.js offers the Tampermonkey install, and its @updateURL points there.
 *
 * The copy in public/tools/ is generated and gitignored. Source: tools/userscript/. `--production` (prebuild) drops
 * the localhost/127.0.0.1 @match lines; `npm run dev` keeps them.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripDevMatches } from './userscript-build.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const from = join(here, '..', '..', '..', 'tools', 'userscript')
const to = join(here, '..', 'public', 'tools')
const production = process.argv.includes('--production')

const source = readFileSync(join(from, 'poe2-companion.user.js'), 'utf8')
mkdirSync(to, { recursive: true })
writeFileSync(join(to, 'poe2-companion.user.js'), production ? stripDevMatches(source) : source)
process.stdout.write(`  tools/poe2-companion.user.js${production ? ' (dev @match lines removed)' : ''}\n`)
