import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
const S='/tmp/silent-offence/'
const {buildSkillInputs}=await import(S+'inputL.mjs'),{readPobSnapshotFromCode}=await import(S+'core.mjs'),{calcPass}=await import(S+'pass.mjs'),{parseModLine}=await import(S+'parse263.mjs')
const g=f=>JSON.parse(readFileSync('packages/data/generated/'+f+'.json')),ps=g('pob-skills')
const data={bases:g('bases').bases,skillLevels:g('skill-levels').actives,exposure:g('skill-levels').exposure,skillTypes:ps.actives,supports:ps.supports,treeNodes:g('passive-tree').nodes}
const d='packages/core/test/reference/',units=[],info={}
for(const n of readdirSync(d)){ if(!existsSync(d+n+'/code.txt'))continue
 const snap=await readPobSnapshotFromCode(readFileSync(d+n+'/code.txt','utf8').trim()); globalThis.__L=[]
 const inp=buildSkillInputs(snap,data); const all=[...new Set(globalThis.__L.flatMap(x=>[...x.weapon,...x.lines]))]
 const wl=new Set(globalThis.__L.flatMap(x=>x.weapon))
 info[n]={lines:all.map(l=>({l,v:(m=>m===null?'null':m.length?'read':'silent')(parseModLine(l)),w:wl.has(l)})),skills:inp.filter(s=>s.input).map(s=>[s.group,s.name,calcPass(s.input).TotalDPS]),main:snap.build.mainSocketGroup}
 // raw consecutive lines so PoB's own joining applies
 for(const L of globalThis.__L) units.push({src:'tree',id:n,lines:L.weapon.concat([])},{src:'tree',id:n,lines:L.lines})
 console.log(n,all.length,'silent',info[n].lines.filter(x=>x.v==='silent').length,'null',info[n].lines.filter(x=>x.v==='null').length,'est',info[n].skills.map(s=>s[1]).join(', '))}
writeFileSync(S+'ref.json',JSON.stringify(info)); writeFileSync(S+'units-ref.json',JSON.stringify(Object.keys(info).flatMap(n=>info[n].lines.map(x=>({src:'x',id:n,lines:[x.l]})))))
