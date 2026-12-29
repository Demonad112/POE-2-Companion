exec(open('/tmp/silent-offence/an.py').read())
H=set(json.load(open(S+'H.json')))
f=lambda v:'new' if v=='new' else '%+.1f%%'%v
def grp(k,n):
    if re.search(r'^Accuracy|>Accuracy|CannotBeEvaded|^All:|^Dex|^Str|^Int|DoubledInherent',n): return 'accuracy and attributes'
    if 'Aftershock' in n or 'AncestralEmp' in n: return 'aftershocks and ancestral boost'
    if re.search(r'Warcry|ExtraEmpowered|Condition:Empowered',n) or 'Warcr' in k and 'Cooldown' in n: return 'warcries'
    if 'CooldownRecovery' in n or 'AdditionalCooldownUses' in n: return 'cooldown recovery'
    if re.search(r'Exposure|Resist|IgnoreElem|IgnoreLight|IgnoreNon|InvertEle',n): return 'enemy resistance and exposure'
    if re.search(r'EnemyModifier>(DamageTaken|Condition)|ChillEffectInc|CoveredInAsh',n): return 'enemy takes more damage'
    if re.search(r'Onslaught|UnholyMight',n): return 'Onslaught and Unholy Might'
    if 'Totem' in k or 'Minion' in k: return 'player damage or speed that names a totem or minion'
    if re.search(r'(Min|Max):BASE',n): return 'added damage from life, mana or charges'
    if re.search(r'EffectOfBonuses|SmallPassive',n): return 'effect of rings, amulet or small passives'
    if re.search(r'Cost',n): return 'skill cost'
    return 'other'
R=collections.defaultdict(list)
for k in H&set(G): R[grp(k,','.join(names(m) for m in G[k][0]['p']['mods']))].append(k)
o=open(S+'results.md','w'); o.write('# Silent lines that move a hit\'s DPS in PoB\n\n`#` stands for a number. The DPS figures are with the line\'s conditions forced on and one stack, at the highest roll found, so they are upper bounds and not typical gains.\n')
for g,ks in sorted(R.items(),key=lambda x:-len(x[1])):
    ps={s['id'] for k in ks for r in G[k] for s in r['srcs'] if s['src']=='tree'}; ms={s['id'] for k in ks for r in G[k] for s in r['srcs'] if s['src'] in('affix','display','mods','mods-only')}
    print(g,len(ks),'lines',len(ps),'passives',len(ms),'mods')
    o.write(f'\n## {g}\n\n{len(ks)} lines, {len(ps)} passives, {len(ms)} mods.\n\n')
    for k in sorted(ks): o.write(f"- {k}: "+', '.join(f"{s} {f(h['forced']['TotalDPS'])}" for s,h in hit[k].items() if 'TotalDPS' in h['forced'])+'\n')
