import {readFileSync} from 'node:fs'
const {buildSkillInputs}=await import('/tmp/silent-offence/input.mjs'),{readPobSnapshotFromCode}=await import('/tmp/silent-offence/core.mjs'),{calcPass}=await import('/tmp/silent-offence/pass.mjs')
const g=f=>JSON.parse(readFileSync('packages/data/generated/'+f+'.json')),ps=g('pob-skills')
const data={bases:g('bases').bases,skillLevels:g('skill-levels').actives,exposure:g('skill-levels').exposure,skillTypes:ps.actives,supports:ps.supports,treeNodes:g('passive-tree').nodes}
const snap=await readPobSnapshotFromCode(readFileSync('packages/core/test/reference/poe2db-smith-of-kitava-shield-wall-99/code.txt','utf8').trim())
const run=()=>Object.fromEntries(buildSkillInputs(snap,data).filter(s=>s.input).map(s=>[s.name,Math.round(calcPass(s.input).TotalDPS)]))
console.log('saved Rage stat',snap.playerStats.Rage,run())
const set=snap.config?.sets??snap.config; const cfg=JSON.stringify(snap).match(/"multiplierRage":\d+/g); console.log(cfg)
const walk=o=>{for(const k in o)if(k==='multiplierRage')o[k]=100;else if(o[k]&&typeof o[k]==='object')walk(o[k])};walk(snap);console.log('config Rage 100',run())
