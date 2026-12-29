exec(open('/tmp/silent-offence/an.py').read())
print(len(G),len(hit), sum(any('err' in (h['forced'] or {}) for h in e.values()) for e in hit.values()))
ATT=['Shield Wall','Leap Slam','Rapid Shot','Ethereal Knives','Fire Trap','Storm Wave']
f=lambda v:'new' if v=='new' else '%+.1f'%v
dps=[k for k,e in hit.items() if any(s in e and 'TotalDPS' in e[s]['forced'] for s in e)]
print('DPS',len(dps))
rows=[]
for k in dps:
    r=G[k][0]; src=collections.Counter(s['src'] for x in G[k] for s in x['srcs'])
    nn=','.join(sorted({names(m) for m in r['p']['mods']}))
    d=' '.join('%s%s'%(s.split()[0][0]+s.split()[1][0] if ' ' in s else s[:2],f(e['forced']['TotalDPS'])) for s,e in hit[k].items() if 'TotalDPS' in e['forced'])
    rows.append((nn,k,d,dict(src)))
for r in sorted(rows): print(r[0],'|',r[1],'|',r[2],'|',' '.join(f'{a}{b}' for a,b in r[3].items()))
