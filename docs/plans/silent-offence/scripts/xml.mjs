import {readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {decodePobExport} from './core.mjs'
const d='packages/core/test/reference/'
for(const n of readdirSync(d)) if(existsSync(d+n+'/code.txt')) writeFileSync(process.argv[2]+'/'+n+'.xml',await decodePobExport(readFileSync(d+n+'/code.txt','utf8').trim()))
