exec(open('/tmp/silent-offence/w/an.py').read())
on={x['build']:{} for x in runs if x['build'].startswith('on-')}
D=set()
for x in runs:
    if not isinstance(x['hits'],dict): continue
    for k,h in x['hits'].items():
        f=h['forced'] or {}
        if x['build'].startswith('on-'):
            if 'TotalDPS' in f: on[x['build']][k]=f['TotalDPS']
        elif 'TotalDPS' in f: D.add(k)
new=(set(on['on-smith'])|set(on['on-bow']))-D
print(len(D),len(new))
for k in sorted(new,key=lambda k:sorted(names(m) for m in G[k][0]['p']['mods'])):
    src=collections.Counter(s['src'] for x in G[k] for s in x['srcs'])
    print(','.join(sorted({names(m) for m in G[k][0]['p']['mods']})),'|',k,'|','smith %s bow %s'%tuple('%+.1f'%on[b][k] if isinstance(on[b].get(k),(int,float)) else on[b].get(k) for b in('on-smith','on-bow')),'|',dict(src))
json.dump({'D':sorted(D),'new':sorted(new)},open('/tmp/silent-offence/H.json','w'))
