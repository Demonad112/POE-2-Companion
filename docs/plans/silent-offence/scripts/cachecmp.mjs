import {readFileSync,writeFileSync} from 'node:fs';const S='/tmp/silent-offence/'
const {parseModLine}=await import(S+'parse263.mjs');const {parsed}=JSON.parse(readFileSync(S+'pob-cache.json'))
const known=new Set(JSON.parse(readFileSync(S+'lines.json')).map(r=>r.text.replace(/\d+(\.\d+)?/g,'#').toLowerCase()))
const out=[];const seen=new Set();for(const [t,p] of Object.entries(parsed)){if(!p.ok||!p.mods?.length)continue;const k=t.replace(/\d+(\.\d+)?/g,'#').toLowerCase();if(known.has(k)||seen.has(k))continue;seen.add(k);const m=parseModLine(t);if(m&&!m.length)out.push([t.replace(/\d+(\.\d+)?/g,'#'),t])}
console.log('extra silent patterns not in generated data',out.length);writeFileSync(S+'pats2.json',JSON.stringify(out));const o=[...Object.entries(parsed)].filter(([t,p])=>p.ok);console.log(o.length)
