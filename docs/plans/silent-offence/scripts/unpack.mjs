import {readFileSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {dirname} from 'node:path'
import {readPack} from 'REPO/packages/pob-calc/web/pack.mjs'
const d='REPO/apps/web/public/pob-calc/a33bc12e3c13977f/packs/'
for(const f of readdirSync(d)) for(const {path,bytes} of readPack(gunzipSync(readFileSync(d+f)))){const p='/tmp/silent-offence/repo/'+path.replace(/^vendor/,'vendor/pob2');mkdirSync(dirname(p),{recursive:true});writeFileSync(p,bytes)}
