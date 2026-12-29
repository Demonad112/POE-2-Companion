import {readFileSync,writeFileSync} from 'node:fs'
const S='/tmp/silent-offence/'
const {parseModLine}=await import(S+(process.env.P??'parse263')+'.mjs')
const U=JSON.parse(readFileSync(S+'units.json')),{segs,parsed}=JSON.parse(readFileSync(S+'pob.json'))
const memo=new Map(),P=l=>{if(!memo.has(l))memo.set(l,parseModLine(l));return memo.get(l)}
const verdict=m=>m===null?'null':m.length?'read':'silent'
const lines=new Map()
U.forEach((u,ui)=>{ const cov=[] // core's joinWrapped
  for(let i=0;i<u.lines.length;i++){const a=u.lines[i],b=u.lines[i+1];const j=b&&/^[a-z]/.test(b)&&!P(a)?.length?`${a} ${b}`:null
    if(j&&P(j)?.length){cov[i]=cov[i+1]='read';i++}else cov[i]=verdict(P(a))}
  for(const [i,e,text] of segs[ui]){const c=cov.slice(i-1,e);const v=c.includes('null')?'null':c.includes('read')?'read':'silent'
    let r=lines.get(text);if(!r)lines.set(text,r={text,p:parsed[text],v,wrapped:e>i,joinedCore:e>i?verdict(P(text)):undefined,srcs:[]})
    if(r.v!==v)r.mixed=[r.v,v]; r.srcs.push({src:u.src,id:u.id,name:u.name,cls:u.cls,k:u.k,a:u.a,kind:u.kind})}})
const all=[...lines.values()]
writeFileSync(S+'lines.json',JSON.stringify(all))
const c={};for(const r of all){const k=(r.p.ok?'pobRead':'pobNo')+'/'+r.v;c[k]=(c[k]??0)+1};console.log(all.length,c, 'mixed',all.filter(r=>r.mixed).length)
const names={};const walk=(m,pre)=>{if(m.type==='LIST'&&m.value&&typeof m.value==='object'&&m.value.mod)walk(m.value.mod,pre+m.name+'>');else{const k=pre+m.name;names[k]=(names[k]??0)+1}}
for(const r of all)if(r.p.ok&&r.v==='silent')for(const m of r.p.mods)walk(m,'')
console.log(Object.entries(names).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+':'+v).join('  '))
