// text size, tap sizes, hand strips, name fit, contrast, win/skip, keyboard, swipe, reduced motion
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined}),u='file://'+process.cwd()+'/page/index.html';let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'pass':'FAIL',n,x)};
const audit=p=>p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'};
 let min=99,mt='';for(const t of document.querySelectorAll('svg text'))if(vis(t)&&t.textContent){const s=t.ownerSVGElement,k=s.clientWidth/s.viewBox.baseVal.width,z=parseFloat(t.getAttribute('font-size'))*k*(t.closest('[aria-current=true]')?1.2:1);if(z<min){min=z;mt=t.textContent}}
 for(const e of document.querySelectorAll('body *:not(svg *):not(script):not(style)'))if(vis(e)&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())){const z=parseFloat(getComputedStyle(e).fontSize);if(z<min){min=z;mt=e.textContent.slice(0,30)}}
 const small=[...document.querySelectorAll('button')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return[r.width,r.height,e.textContent.trim()||e.getAttribute('aria-label')]}).filter(r=>r[0]<44||r[1]<44);
 const over=[...document.querySelectorAll('.chrome .g')].filter(t=>vis(t)&&t.textContent&&t.getBBox().width>168).map(t=>t.textContent);
 return{min:+min.toFixed(1),mt,small,over,side:document.documentElement.scrollWidth>innerWidth}});
const strips=p=>p.evaluate(()=>{const f=document.getElementById('fan'),r=f.getBoundingClientRect(),n={};
 // narrowest run a finger can hit on each card, over the middle rows of the hand
 for(const q of [.3,.4,.5,.6,.7,.8]){const y=r.top+16+(r.height-50)*q,c={};for(let x=r.left;x<r.right;x++){const k=document.elementFromPoint(x,y)?.closest('#fan .card');if(k)c[k.dataset.n]=(c[k.dataset.n]||0)+1}for(const k of f.children){const v=c[k.dataset.n]||0;n[k.dataset.n]=Math.min(n[k.dataset.n]??999,v)}}return n});
await Promise.all([360,390,1440].map(async w=>{const p=await b.newPage({viewport:{width:w,height:w>900?900:844},deviceScaleFactor:1,hasTouch:w<900});p.setDefaultTimeout(5000);const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto(u);await p.waitForTimeout(400);
 const A=async n=>{const a=await audit(p);ok(`${w} ${n} text>=12`,a.min>=12,a.min+' '+a.mt);ok(`${w} ${n} taps>=44`,!a.small.length,JSON.stringify(a.small));ok(`${w} ${n} names fit, no side scroll`,!a.over.length&&!a.side,a.over)};
 const all={};for(let i=0;i<5;i++){await p.waitForTimeout(420);const s=await strips(p);for(const k in s)all[k]=Math.min(all[k]??999,s[k]);await p.locator('#fan [aria-current=true]').focus();await p.keyboard.press('ArrowRight')}
 ok(`${w} act 1 strips>=44`,Math.min(...Object.values(all))>=44,JSON.stringify(all));await A('hand1');
 await p.click('[data-a="6"]');await p.waitForTimeout(420);ok(`${w} act 6 strips>=44`,Math.min(...Object.values(await strips(p)))>=44);
 await p.click('[data-v=binder]');await p.waitForTimeout(300);await A('binder');ok(`${w} no errors`,!er.length,er.join());await p.close()}));
const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(5000);await p.goto(u);await p.waitForTimeout(300);const E=(f,a)=>p.evaluate(f,a);
// win Beira again: take back, win, skip
await p.click('[data-do=undo]');await p.click('[data-do=win]');await p.waitForTimeout(600);ok('win is playing',(await p.textContent('#hint'))==='Tap to skip');await p.click('#slot .face');ok('tap skips',(await p.textContent('#hint')).includes('in your binder'),await p.textContent('#hint'));
await p.click('#win');ok('next card',(await p.textContent('#how h3'))==='+2 passive points');
await p.click('[data-v=won]');await p.locator('#grid .card').first().focus();await p.keyboard.press('Enter');ok('enter opens',await E(()=>document.getElementById('big').open));const s0=Date.now();await p.click('#win');await p.waitForFunction(()=>document.getElementById('hint').textContent!=='Tap to skip');ok('win about 2 s',Date.now()-s0<3200&&Date.now()-s0>1800,Date.now()-s0+' ms');
await p.keyboard.press('Escape');ok('escape closes, focus returns',await E(()=>!document.getElementById('big').open&&document.activeElement.className==='card'));
await E(()=>scrollTo(0,0));await p.mouse.move(200,350);await p.mouse.down();await p.mouse.move(110,305,{steps:4});await p.mouse.up();ok('swipe moves on',(await p.textContent('#how h3'))==='+30 Spirit',await p.textContent('#how h3'));
await p.click('[data-v=binder]');await p.locator('.turn').focus();await p.keyboard.press('Enter');ok('binder card turns over',await E(()=>document.querySelector('.turn').classList.contains('back')));
const q=await b.newPage({viewport:{width:360,height:740},reducedMotion:'reduce'});await q.goto(u);await q.waitForTimeout(300);await q.click('[data-do=undo]');await q.click('[data-do=win]');ok('reduced motion: finished at once',(await q.textContent('#hint')).includes('in your binder'));
const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},C=(a,b)=>{const[x,y]=[L(a),L(b)].sort((m,n)=>n-m);return +((x+.05)/(y+.05)).toFixed(1)};
for(const[n,a,z]of[['won plate','#1b1204','#c4932c'],['not won name','#f3eee4','#131318'],['not won reward','#c4bfb6','#131318'],['won corner','#ffefc4','#09090b'],['not won corner','#f3eee4','#09090b'],['slot icon','#9b958b','#0d0d10'],['missed','#e0a63a','#0d0d10']])ok('contrast '+n,C(a,z)>=4.5,C(a,z));
console.log(bad?bad+' FAILED':'all passed');await b.close()})()
