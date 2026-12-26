import json,base64
import pathlib
R=str(pathlib.Path(__file__).resolve().parents[4]/'apps/web/src/app/fonts')+'/';b=lambda f:base64.b64encode(open(R+f,'rb').read()).decode()
C=[(6,2,'Kabala','+2 passive points','A gigantic cobra rearing up out of its own coils, hood spread wide, facing forward, wearing a slim jewelled queen’s headband. Broad scales, each one a pane of glass',''),
(7,2,'Relic Altar','+1 charm slot','A heavy carved stone altar with two large ancient amulets standing upright on it side by side, one shaped like a coiled snake and one like a curved tusk, light pouring up between them',''),
(8,2,'Final Letter','+2 passive points','A skeleton’s hand reaching up from sand, holding a folded parchment letter closed with a large cracked amber wax seal. The letter is the biggest and brightest shape. The parchment is blank',''),
(9,2,'Garukhan Shrine','+10% lightning resistance','A tall stone shrine statue of a hooded woman with huge feathered wings raised high, holding one jagged lightning bolt upright in both hands','the lightning bolt and a thin glow around it are bright electric yellow (#ffe23d)'),
(10,3,'Mighty Silverfist','+2 passive points','A colossal, furious gorilla facing forward, both giant fists raised and clenched in front of its chest. The fists and forearms are pale polished silver-grey glass, the fur is black obsidian',''),
(11,3,'Servi’s Venom','Pick 1 bonus','A large round glass flask with a cork, filled with glowing amber venom, with a thin snake skeleton wound around it and its fanged skull resting over the neck of the flask',''),
(12,3,'Ignagduk','+30 Spirit','An ancient bog witch facing forward, gaunt wrinkled face with glowing amber eyes, under a wide tangled hood made of twisted roots and hanging moss, long bony fingers holding a small glowing skull beneath her chin',''),
(13,3,'Blackjaw','+10% fire resistance','A massive ancient war machine shaped like a brute, black iron plates, a huge hinged lower jaw like a furnace door hanging open, a burning core blazing in its chest','the fire inside the jaw and the core in the chest are deep ember red (#cf4524)'),
(14,3,'Sacrificial Heart','+2 passive points','A large golden human heart, stylised and clean with no blood, floating above a stepped stone bowl, with long straight rays of light spreading out behind it',''),
(15,4,'Omniphobia','+2 passive points','A tall ghostly figure of fear made of black smoke, its whole body covered in many wide open glowing amber eyes, one enormous screaming mouth in the middle, long clawed hands reaching forward',''),
(16,4,'Navali’s Gift','+5% Mana','Two open cupped hands held upwards, offering one large glowing teardrop of light that floats just above the palms, thin beaded bracelets on the wrists',''),
(17,4,'Three Tattoos','Pick 3 bonuses','A strong raised forearm and clenched fist seen from the front, with three separate wide glowing gold tattoo bands around it: one of waves, one of flames, one of zigzags. Simple invented shapes, not taken from any real culture’s tattoos',''),
(18,4,'Yama the White','+2 passive points','A towering warrior in bone-white and pale smoke-grey armour, facing forward, blank white mask with narrow glowing eye slits, long white hair flowing to both sides, both hands on a broad sword pointing down',''),
(19,4,'Shark Fin','Pick 1 bonus','A monstrous pale great white shark leaping straight up out of dark water, seen from the side, jaws open, with one oversized, scarred, golden back fin as the brightest part',''),
(20,4,'Goddess of Justice','Pick 1 bonus','A cracked stone statue of a blindfolded goddess facing forward, holding a pair of balance scales high in one hand and a sword pointing down in the other, one glowing flask sitting in each scale pan',''),
(21,5,'Vermin Lord','+5% Life','A gigantic armoured cockroach seen from directly above, wings half open, long curved antennae, thick spiked legs, its shell built from plates of amber and bronze glass',''),
(22,5,'Thrax','+2 passive points','A battered gladiator’s helmet facing forward with a tall fanned crest, dark empty eye holes with a faint amber glow, two short swords crossed behind it',''),
(23,5,'Heart of the Blight','+40 Spirit','A huge swollen seed pod glowing amber from inside, gripped tightly by thick black thorned roots that twist up around it like claws, cracks of light showing between the roots',''),
(24,5,'Armando','+2 passive points','A sinister showman’s face mask facing forward with a very wide grin, curled moustache and a tall black top hat with a gold band, heavy stage curtains parted on both sides','')]
T='''Use the two attached images as the exact style reference: same glass, same gold leadwork, same lighting, same level of detail. New subject below.

SUBJECT: %s.

STYLE: Gothic cathedral stained glass made of black obsidian, smoky grey, amber, honey and bronze glass. Raised, gleaming gold lead lines of varied thickness, every pane fully closed by a line. Light glows through the glass from behind. Rich glass texture with small bubbles and streaks. Near-black night sky with a few small gold stars.

COMPOSITION: Portrait, 4:5. One large subject, centred, filling about 75%% of the height, with clear empty night sky above it and on both sides. Strong silhouette that reads at thumbnail size. Keep both top corners dark and empty, the top left most of all.

COLOUR: %s

DO NOT include: text, letters, numbers, frame, border, arch, card, nameplate, watermark or signature. Original design, not based on any game or film.'''
cards=[dict(n=n,a=a,name=m,r=r,t=T%(s,f'Only black, smoke, amber, gold and bronze, with one exception: {c}. Use that colour nowhere else. No blue, green or purple.' if c else 'Only black, smoke, amber, gold and bronze. No blue, red, green or purple.')) for n,a,m,r,s,c in C]
assert len(cards)==19
h='''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#08080a"><title>Campaign card prompts</title><meta name="claude:search" content="Nineteen ready-to-copy picture prompts for the stained glass campaign cards in Acts 2 to 5. Each has a Copy button and a Done tick, with the two style pictures to attach at the top. Black page with gold accents.">
<style>@font-face{font-family:"EB Garamond";font-weight:400 800;src:url(data:font/woff2;base64,%s)}@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,%s)}
:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}body{margin:0;background:#08080a;color:#f3eee4;font:16px/1.5 Inter,system-ui,sans-serif;overflow-x:clip}main{max-width:760px;margin:auto;padding:28px 16px 64px}
h1,h2,h3{font-family:"EB Garamond",Georgia,serif;line-height:1.1;margin:0}h1{font-size:38px}h2{font-size:28px;margin:40px 0 4px}h3{font-size:22px}p,ol{color:#b1aca3;margin:8px 0;max-width:60ch}ol{padding-left:22px}
.style{display:grid;grid-template-columns:repeat(2,minmax(0,150px));gap:12px;margin:16px 0}.style img{width:100%%;height:auto;display:block;border-radius:6px}
article{border-top:1px solid #36343c;padding:16px 0}.top{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.top>div{flex:1 1 180px}@media(max-width:520px){.top>div{flex-basis:100%%}.copy{flex:1}}.top small{display:block;font-size:14px;color:#b1aca3}
button{min-height:44px;padding:0 18px;border-radius:6px;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}.copy{border:0;background:linear-gradient(#f0c65a,#c9962c);color:#1b1204;min-width:132px}.done{border:1px solid #36343c;background:#0d0d10;color:#b1aca3}.done[aria-pressed=true]{background:#312a1c;color:#f6dc92}
button:focus-visible,summary:focus-visible{outline:2px solid #e3b341;outline-offset:3px}summary{min-height:44px;display:flex;align-items:center;color:#e3b341;font-size:15px;cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 Inter,system-ui,sans-serif;background:#0d0d10;border:1px solid #36343c;border-radius:6px;padding:14px;margin:0;user-select:all;-webkit-user-select:all}</style></head><body><main>
<h1>Campaign card prompts</h1><p>19 pictures left, for Acts 2 to 5.</p>
<ol><li>Start a new Gemini chat for each card.</li><li>Attach the wolf and the moon woman every time.</li><li>Copy the prompt, paste it and ask for the largest size.</li><li>Upload the picture to our chat.</li></ol>
<div class="style"><img src="img/wolf.jpg" alt="Style picture 1: the wolf"><img src="img/moon-woman.jpg" alt="Style picture 2: the moon woman"></div>
<div id="list"></div></main><script>{const D=%s;let done=[];try{done=JSON.parse(localStorage.cardPromptsDone||'[]')}catch{}
const acts=[2,3,4,5],el=document.getElementById('list');el.innerHTML=acts.map(a=>`<section><h2>Act ${a}</h2>${D.filter(c=>c.a===a).map(c=>`<article><div class="top"><div><h3>${c.name}</h3><small>${c.r}</small></div><button class="copy" data-n="${c.n}" aria-label="Copy the ${c.name} prompt">Copy prompt</button><button class="done" data-d="${c.n}" aria-pressed="${done.includes(c.n)}" aria-label="${c.name} picture done">Done</button></div><details><summary>Read the prompt</summary><pre>${c.t}</pre></details></article>`).join('')}</section>`).join('');
el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.d){const n=+b.dataset.d,on=!done.includes(n);done=on?[...done,n]:done.filter(x=>x!==n);b.setAttribute('aria-pressed',on);try{localStorage.cardPromptsDone=JSON.stringify(done)}catch{}return}
const c=D.find(c=>c.n===+b.dataset.n);try{await navigator.clipboard.writeText(c.t);b.textContent='Copied'}catch{b.closest('article').querySelector('details').open=true;getSelection().selectAllChildren(b.closest('article').querySelector('pre'));b.textContent='Copy from below'}setTimeout(()=>b.textContent='Copy prompt',2200)}}</script></body></html>'''%(b('eb-garamond-latin.woff2'),b('inter-latin.woff2'),json.dumps(cards,ensure_ascii=False))
open('index.html','w').write(h)
