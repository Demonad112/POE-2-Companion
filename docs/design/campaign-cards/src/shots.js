// screenshots of every main state at 360, 390 and 1440 -> work/
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined}),u='file://'+process.cwd()+'/page/index.html';
await Promise.all([360,390,1440].map(async w=>{const p=await b.newPage({viewport:{width:w,height:w>900?900:844},deviceScaleFactor:w>900?1:2}),er=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));
 const s=async n=>{await p.waitForTimeout(650);await p.screenshot({path:`work/s-${w}-${n}.png`});console.log(w,n,'scrollW',await p.evaluate(()=>document.documentElement.scrollWidth),er.join('|'))};
 await p.goto(u);await s('hand1');await p.screenshot({path:`work/s-${w}-full.png`,fullPage:true});
 {const r=await p.locator('#fan .card').nth(2).boundingBox();await p.mouse.click(r.x+r.width-24,r.y+90)};await s('hand1-mid');
 await p.click('[data-a="6"]');await s('hand6');await p.click('[data-do=win]');await p.waitForTimeout(1200);await p.screenshot({path:`work/s-${w}-winning.png`});await p.waitForTimeout(1700);await s('won');
 await p.click('#close');await s('binder');await p.click('#flip');await s('binder-back');await p.click('.slot[data-n="2"]');await s('binder-missed')}));await b.close()})()
