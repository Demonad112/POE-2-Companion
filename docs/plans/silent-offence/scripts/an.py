import json,re,collections
S='/tmp/silent-offence/'
L=[r for r in json.load(open(S+'lines.json')) if r['p']['ok'] and r['v']=='silent']
key=lambda t:re.sub(r'\d+(\.\d+)?','#',t)
G=collections.defaultdict(list)
for r in L: G[key(r['text'])].append(r)
import glob
runs=[x for f in sorted(glob.glob(S+'sweep.*.json')) for x in json.load(open(f))]
def names(m,pre=''):
    if m['type']=='LIST' and isinstance(m.get('value'),dict) and 'mod' in m['value']: return names(m['value']['mod'],pre+m['name']+'>')
    return pre+m['name']+':'+m['type']
hit={}
for k,rs in G.items():
    e={}
    for x in runs:
        h=x['hits'].get(k) if isinstance(x['hits'],dict) else None
        if h: e[x['skill']]=h
    if e: hit[k]=e
