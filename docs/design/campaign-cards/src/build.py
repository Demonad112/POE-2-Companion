import json,base64,os
import pathlib
R=str(pathlib.Path(__file__).resolve().parents[4]/'apps/web/src/app/fonts')+'/'
b=lambda f:base64.b64encode(open(R+f,'rb').read()).decode()
fonts=f'@font-face{{font-family:"EB Garamond";font-weight:400 800;src:url(data:font/woff2;base64,{b("eb-garamond-latin.woff2")})}}@font-face{{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,{b("inter-latin.woff2")})}}'
# how-to text follows apps/web/src/data/campaign.ts
C=lambda n,act,name,reward,bonus,icon,zone,how:dict(n=str(n),act=act,name=name,reward=reward,bonus=bonus,icon=icon,zone=zone,how=how,pic=os.path.exists(f'page/img/{n}-lit.webp'))
P='+2 passive points'
cards=[C(1,1,'Beira','+10% cold resistance','+10%','shield','Clearfell','North of the start of the zone. Use the Head of the Winter Wolf she drops.'),
C(2,1,'The Crowbell',P,'+2','star','The Hunting Grounds','Kill it in a side area of the Hunting Grounds.'),
C(3,1,'King in the Mists','+30 Spirit','+30','spirit','Freythorn','Activate the Ritual altars, kill him, then use the Gembloom Skull he drops.'),
C(4,1,'Una’s Lute',P,'+2','star','Ogham Farmlands','Find the lute in the farmlands and hand it to Una.'),
C(5,1,'Candlemass','+20 Life','+20','heart','Ogham Manor','Kill the Living Rite, then use Candlemass’ Essence.'),
C(25,6,'Oriana',P,'+2','star','Oriana’s Dream','Finish the three dreams to reach her. She is on the main path.'),
C(26,6,'Doryani',P,'+2','star','The Ziggurat Refuge','Speak to him after The Beast. Check your bag for the book.')]
h=open('src/page.html').read()
h=h.replace('/*FONTS*/',fonts).replace('/*CARDS*/',json.dumps(cards)).replace('/*MAPS*/',open('src/maps.json').read())
open('page/index.html','w').write(h);print(len(h)//1024,'KB')
print('pictures missing:',[c['name'] for c in cards if not c['pic']])
