// units: {src, id, name, cls?, lines:[...]}
import {readFileSync,writeFileSync} from 'node:fs'
const d='packages/data/generated/', J=f=>JSON.parse(readFileSync(d+f,'utf8'))
const strip=t=>t.replace(/\[(?:[^\]|]+\|)?([^\]]+)\]/g,'$1')
// highest roll, sign kept
export const maxRoll=t=>t.replace(/([+-]?)\((-?\d+(?:\.\d+)?)[-–](-?\d+(?:\.\d+)?)\)/g,(_,s,a,b)=>{ if(s==='-') return '-'+b; if(s==='+'&&b[0]==='-') return b; return s+b})
const U=[]; const add=(src,id,name,lines,x={})=>{lines=lines.flatMap(l=>strip(l).replace(/\{[^}]*\}/g,'').split('\n')).map(l=>l.trim()).filter(Boolean); if(lines.length)U.push({src,id,name,lines:lines.map(maxRoll),...x})}
const T=J('passive-tree.json').nodes
for(const [id,n] of Object.entries(T)){ if(n.s?.length)add('tree',id,n.n,n.s,{k:n.k,a:n.a}); for(const [c,s] of Object.entries(n.v??{}))add('tree',id,n.vn?.[c]??n.n,s,{k:n.k,a:n.a,cls:c}); for(const o of n.o??[])add('tree',id,n.n,o.s,{k:n.k,opt:o.e})}
const M=J('mod-tiers.json'); for(const [id,m] of Object.entries(M.mods))add('affix',id,m.name,[m.text],{more:m.stats.length>1}); for(const [id,m] of Object.entries(M.displayOnly))if(m.text)add('display',id,null,[m.text])
for(const [n,b] of Object.entries(J('bases.json').bases))if(b.implicit?.length)add('base',n,n,b.implicit)
const seen=new Set([...Object.keys(M.mods),...Object.keys(M.displayOnly)])
for(const m of J('mods.json').mods)add(seen.has(m.id)?'mods':'mods-only',m.id,m.affix,m.stats.map(s=>s.text).filter(Boolean),{kind:m.kind})
for(const g of J('monk-gloves.json'))add('gloves',g.modId,null,g.transformed)
writeFileSync(process.argv[2],JSON.stringify(U)); console.log(U.length,U.reduce((a,u)=>a+u.lines.length,0),new Set(U.flatMap(u=>u.lines)).size)
