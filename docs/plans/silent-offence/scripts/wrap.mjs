import {readFileSync} from 'node:fs'
const {parseModLine:P}=await import('/tmp/silent-offence/parse263.mjs'),{segs,parsed}=JSON.parse(readFileSync('/tmp/silent-offence/pob.json')),U=JSON.parse(readFileSync('/tmp/silent-offence/units.json'))
const g=new Map()
U.forEach((u,i)=>{for(const [a,b,t] of segs[i]){if(b<=a||!parsed[t].ok)continue
 const parts=u.lines.slice(a-1,b).map(l=>P(l)),j=P(t),v=m=>m===null?'null':m.length?'read':'silent'
 const pv=parts.map(v).join('+'),k=pv+' => '+v(j)
 if(!g.has(k))g.set(k,new Map());const m=g.get(k);m.set(t,(m.get(t)??new Set()).add(u.src+':'+u.id))}})
for(const [k,m] of g){console.log('##',k,m.size);if(!/=> silent/.test(k))for(const [t,s] of m)console.log('   ',t,'|',[...s].slice(0,3).join(' '),s.size,'|',parsed[t].mods.map(x=>x.name+(x.value?.mod?'>'+x.value.mod.name:'')).join(','))}
