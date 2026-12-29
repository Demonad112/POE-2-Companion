exec(open('/tmp/silent-offence/w/an.py').read())
D={k for k,e in hit.items() if any('TotalDPS' in h['forced'] for h in e.values())}
print('--- moved something else, not DPS')
for k,e in hit.items():
    if k in D: continue
    m={x for h in e.values() for x in h['forced']}
    print(','.join(sorted({names(m) for m in G[k][0]['p']['mods']})),'|',k,'|',' '.join(sorted(m)))
print('--- name candidates')
pat=re.compile(r'Damage(?!Taken|.*Leech|.*Taken|.*Recoup)|Crit|Speed|Reload|Bolt|Ammo|Clip|Projectile|Penetr|Convert|Double|Lucky|Rage|Charges(Max|Min)|Aftershock|Repeat|Mine|Trap|Ballista|Totem|WeaponData|SkillData|Explode|JewelFunc|Accuracy|Exposure|Resist$|ArmourBreak|IgnoreEnemy|Empower|Exert|Ancestral|Cooldown|Keystone|GemProperty|Supported|Culling|Cull|Impale|Unarmed|HollowPalm|DualWield|Grenade|Combo|Intimid|Unnerve|Shock|Consecrated|EffectOf|Magnitude|Withered|Wither|Uptime|Volley|SplitCount|AttackTime|Channel|Doubled',re.I)
bad=re.compile(r'^(MovementSpeed|ProjectileSpeed|(Fire|Cold|Lightning|Chaos|Elemental)Resist(Max)?|PhysicalDamage(Life|Mana)Leech|.*DamageTaken.*|.*Recoup.*|.*TakenAs.*|MovementSpeedPenalty)(:|$)')
for k,rs in sorted(G.items(),key=lambda kv:names(kv[1][0]['p']['mods'][0]) if kv[1][0]['p']['mods'] else ''):
    if k in hit or not rs[0]['p']['mods']: continue
    ns=sorted({names(m) for m in rs[0]['p']['mods']})
    if any(n.startswith('MinionModifier') for n in ns): continue
    c=[n for n in ns if pat.search(n.split(':')[0]) and not bad.match(n)]
    if c: 
        src=collections.Counter(s['src'] for x in rs for s in x['srcs'])
        print(','.join(c)[:90],'|',k[:170],'|',' '.join(f'{a}{b}' for a,b in src.items()))
