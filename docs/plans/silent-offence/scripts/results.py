exec(open('/tmp/silent-offence/w/an.py').read())
o=json.load(open('/tmp/silent-offence/groups.json')); w=open('/tmp/silent-offence/results.md','w')
w.write("""# Dropped lines that move a hit's DPS in PoB

215 line patterns; `#` stands for a number. **Default** is the largest change with the build's own config, **Forced** the largest with the line's conditions on and at most one stack, both at the highest roll found, so they are upper bounds and not typical gains. A dash means no change. The skill in brackets is where the change was largest. Builds with a bare character (the crossbow code and the bow, spear and grenade copies of it) inflate some figures.

Passives, Rollable and Other count generated data that comes from PoB: passive nodes, craftable and corrupted tiers with bases and monk gloves, and `displayOnly` text (uniques and similar). `mods.json` is not counted, because it includes monster, map and heist mods. "Old lines" are in that data but on no passive, no rollable mod, no base and no unique in the pinned PoB.

""")
def best(l): 
    l=[x for x in l if isinstance(x[0],(int,float))]
    if not l: return '-'
    v,s=max(l,key=lambda x:abs(x[0])); return '%+.1f%% (%s)'%(v,s)
for g in sorted(o,key=lambda g:-len(o[g]['live'])):
    ks=o[g]['live']
    w.write(f"## {g}\n\n| Line | Default | Forced | Passives | Rollable | Other |\n|---|---|---|---|---|---|\n")
    for k in ks:
        d,f=[],[]
        for x in runs:
            h=x['hits'].get(k) if isinstance(x['hits'],dict) else None
            if not h: continue
            f.append(((h['forced'] or {}).get('TotalDPS'),x['skill']))
            if not x['build'].startswith('on-'): d.append(((h.get('asis') or {}).get('TotalDPS'),x['skill']))
        c=lambda *s:len({y['id'] for r in G[k] for y in r['srcs'] if y['src'] in s})
        w.write(f"| {k} | {best(d)} | {best(f)} | {c('tree')} | {c('affix','base','gloves')} | {c('display')} |\n")
    if o[g]['dead']: w.write('\nOld lines: '+'; '.join(o[g]['dead'])+'.\n')
    w.write('\n')
