# pats.json, and copies of two reference builds: other weapons (syn-*), and many conditions switched on (on-*)
import json,re
S='/tmp/silent-offence/'
key=lambda t:re.sub(r'\d+(\.\d+)?','#',t); G={}
for r in json.load(open(S+'lines.json')):
    if r['p']['ok'] and r['v']=='silent':
        v=[float(x) for x in re.findall(r'\d+(?:\.\d+)?',r['text'])]; k=key(r['text'])
        if k not in G or v>G[k][0]: G[k]=(v,r['text'])
json.dump([[k,t] for k,(v,t) in G.items()],open(S+'pats.json','w'))
b=open(S+'xml/pob2-crossbow.xml').read()
gem='gemId="Metadata/Items/Gem/SkillGemArmourPiercingRounds" level="20" nameSpec="Armour Piercing Rounds" quality="0" skillId="ArmourPiercingBoltsAmmoPlayer" variantId="ArmourPiercingRounds"'
item="Test Volley\nSiege Crossbow"
def syn(n,gid,name,sid,var,base=None):
    x=b.replace(gem,f'gemId="{gid}" level="20" nameSpec="{name}" quality="0" skillId="{sid}" variantId="{var}"')
    if base: x=x.replace(item,"Test Volley\n"+base).replace("30% increased Reload Speed\n","")
    open(S+f'xml/{n}.xml','w').write(x)
syn('syn-bow','Metadata/Items/Gems/SkillGemLightningArrow','Lightning Arrow','LightningArrowPlayer','LightningArrow','Gemini Bow')
syn('syn-spear','Metadata/Items/Gems/SkillGemLightningSpear','Lightning Spear','LightningSpearPlayer','LightningSpear','Grand Spear')
syn('syn-slash','Metadata/Items/Gems/SkillGemWhirlingSlash','Whirling Slash','WhirlingSlashPlayer','WhirlingSlash','Grand Spear')
syn('syn-gren','Metadata/Items/Gem/SkillGemExplosiveGrenade','Explosive Grenade','ExplosiveGrenadePlayer','ExplosiveGrenade')
on="usePowerCharges useFrenzyCharges useEnduranceCharges conditionEnemyShocked conditionEnemyChilled conditionEnemyFrozen conditionEnemyIgnited conditionEnemyBleeding conditionEnemyPoisoned conditionEnemyCursed conditionEnemyHeavyStunned conditionEnemyFireExposure conditionEnemyColdExposure conditionEnemyLightningExposure conditionUsedWarcryRecently conditionLowLife parryActive buffOnslaught CanApplyFireExposure CanApplyColdExposure CanApplyLightningExposure conditionEnemyArmourBroken conditionEnemyBlinded conditionHaveTotem".split()
num={"multiplierRage":200,"multiplierWitheredStackCount":10,"multiplierPoisonOnEnemy":5,"TotemsSummoned":3,"multiplierMinionsInPresence":3}
blk="\n".join(["","50% increased Spell Damage","50% increased Projectile Speed","50% increased Minion Damage","50% increased Companion Damage","Minions have 30% increased Attack Speed","50% increased Damage","100% increased Critical Hit Chance",""])
def mk(a,z,extra=lambda x:x):
    x=open(S+f'xml/{a}.xml').read(); have=set(re.findall(r'<Input [^>]*?name="(\w+)"',x)); ins=''.join(f'<Input boolean="true" name="{n}"/>' for n in on if n not in have)
    for n,v in num.items(): x=re.sub(rf'<Input name="{n}" number="[^"]*"/>','',x); ins+=f'<Input name="{n}" number="{v}"/>'
    x=x.replace('<ConfigSet id="1">','<ConfigSet id="1">'+ins,1)
    if '<CustomModifierBlock' in x: x=re.sub(r'(<CustomModifierBlock[^>]*>)\s*(</CustomModifierBlock>)',lambda m:m[1]+blk+m[2],x,count=1)
    else: x=x.replace('</ConfigSet>','<CustomModifierBlock enabled="true" title="Default">'+blk+'</CustomModifierBlock></ConfigSet>',1)
    x=extra(x); assert blk in x; open(S+f'xml/{z}.xml','w').write(x)
def quiver(x):
    x=x.replace('<ItemSet ','<Item id="2">\nRarity: RARE\nTest Quiver\nVolant Quiver\nImplicits: 0\n40% increased Damage with Bow Skills\nAdds 10 to 20 Physical Damage to Attacks\n</Item>\n<ItemSet ',1)
    return x.replace('<Slot itemId="0" itemPbURL="" name="Weapon 2"/>','<Slot itemId="2" itemPbURL="" name="Weapon 2"/>',1)
mk('poe2db-smith-of-kitava-shield-wall-99','on-smith'); mk('syn-bow','on-bow',quiver)
