from PIL import Image
for w in (390,360):
    al=[Image.open(f'work/s-{w}-{n}.png') for n in ('hand1','hand1-mid','hand6','winning','won','binder','binder-back','binder-missed')]
    W,H=al[0].size;s=Image.new('RGB',(W*4,H*2))
    for i,m in enumerate(al): s.paste(m,(i%4*W,i//4*H))
    s.resize((W*2,H)).save(f'work/sheet-{w}.png')
