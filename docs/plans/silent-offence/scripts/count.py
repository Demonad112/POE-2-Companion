import glob
exec(open('/tmp/silent-offence/w/an.py').read())
H=json.load(open('/tmp/silent-offence/H.json')); P=set(H['D'])|set(H['new'])
uq=set()
for f in glob.glob('/tmp/silent-offence/repo/vendor/pob2/src/Data/Uniques/**/*.lua',recursive=True):
    for l in open(f,encoding='utf8'):
        l=re.sub(r'\{[^}]*\}','',l).strip(); l=re.sub(r'\(-?\d+(\.\d+)?[-–]-?\d+(\.\d+)?\)','#',l); uq.add(re.sub(r'\d+(\.\d+)?','#',l).lower())
def grp(k,n):
    if re.search(r'^Accuracy|>Accuracy|CannotBeEvaded|^All:|^Dex|^Str|^Int|DoubledInherent',n): return 'Accuracy and attributes'
    if 'Aftershock' in n or 'AncestralEmp' in n or 'AncestrallyB' in n: return 'Aftershocks and Ancestral Boost'
    if re.search(r'Rage(?!Cost)',n) or 'CanGainRage' in n: return 'Rage'
    if re.search(r'Warcr|ExtraEmpowered|Condition:Empowered|Empowered',n) or 'Warcr' in k and 'Cooldown' in n: return 'Warcries and Empowered Attacks'
    if re.search(r'CooldownRecovery|AdditionalCooldownUses|Cooldown',n): return 'Cooldown recovery and uses'
    if re.search(r'CurseEffect|EnemyCurseLimit',n): return 'Curse magnitude'
    if re.search(r'Grenade',n+k): return 'Grenades'
    if re.search(r'Keystone',n): return 'Keystone granted by an item'
    if re.search(r'Exposure|Resist|IgnoreElem|IgnoreLight|IgnoreNon|InvertEle|ArmourBreakBelow',n): return 'Enemy resistance, exposure and armour'
    if re.search(r'ShockMagnitude|EnemyModifier>|ChillEffectInc|CoveredInAsh|ShockBase|DarkWhisper|Hindered',n): return 'Enemy takes more damage, Blind and Shock'
    if re.search(r'Onslaught|UnholyMight',n): return 'Onslaught and Unholy Might'
    if re.search(r'AppliesTo',n): return 'Other increases also apply to attacks'
    if 'Totem' in k or 'Minion' in k: return 'Player bonuses that name a totem or minion'
    if re.search(r'(Min|Max):BASE',n): return 'Added damage from life, mana or charges'
    if re.search(r'EffectOfBonuses|SmallPassive',n): return 'Effect of rings, amulet, quiver or small passives'
    if re.search(r'Cost',n): return 'Skill cost'
    return 'other'
ref=json.load(open('/tmp/silent-offence/ref.json')); est={b for b,i in ref.items() if i['skills']}
R=collections.defaultdict(list)
for k in P: R[grp(k,','.join(names(m) for m in G[k][0]['p']['mods']))].append(k)
out={}
print('patterns',len(P))
for g,ks in sorted(R.items(),key=lambda x:-len(x[1])):
    s=lambda c:{x['id'] for k in ks for r in G[k] for x in r['srcs'] if x['src']==c}
    live=[k for k in ks if any(x['src'] in('tree','affix','base','gloves') for r in G[k] for x in r['srcs']) or k.lower() in uq]
    b={n for n,i in ref.items() for x in i['lines'] if x['v']=='silent' and key(x['l']) in ks}
    print(f"{g} | lines {len(ks)} live {len(live)} | tree {len(s('tree'))} affix {len(s('affix'))} base+gloves {len(s('base')|s('gloves'))} display {len(s('display'))} | {sorted(x+('' if x in est else '(spell)') for x in b)}")
    out[g]={'live':sorted(live),'dead':sorted(set(ks)-set(live))}
json.dump(out,open('/tmp/silent-offence/groups.json','w'),indent=1)
