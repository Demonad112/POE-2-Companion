"""Stained glass art pipeline: python3 src/art.py
art/<n>.png (window crop, 180:212) -> page/img/<n>-lit.webp, <n>-off.webp, src/maps.json (pane light-up order)."""
import json, base64, io, sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as nd
from skimage.filters import sato
from skimage.segmentation import watershed
from skimage.feature import peak_local_max
W,H=720,848
# hand-traced skin outline (720x848 px, on the gold lines) that gets a smoky amber lift
FACE={'25':[(500,222),(514,240),(521,262),(526,285),(525,305),(530,322),(543,342),(558,362),(559,372),(550,380),(538,386),(538,397),(540,406),(532,415),(536,425),(528,435),(526,445),(530,458),(525,470),(518,476),(485,477),(460,476),(445,484),(437,495),(430,520),(420,545),(412,570),(411,590),(413,612),(400,602),(392,570),(385,545),(373,512),(377,490),(370,465),(372,445),(386,430),(396,415),(398,400),(394,375),(394,350),(410,338),(425,312),(435,285),(460,268),(475,248),(482,230)]}
def lum(a): return a@np.array([.2126,.7152,.0722])
def run(n):
    im=Image.open(f'art/{n}.png').convert('RGB').resize((W,H),Image.LANCZOS)
    im=im.filter(ImageFilter.UnsharpMask(1.6,70,3))
    a=np.asarray(im).astype(float)/255; L=lum(a)
    ridge=sato(nd.gaussian_filter(L,.8),sigmas=[2,3],black_ridges=False); ridge=np.clip(ridge/np.percentile(ridge,98.5),0,1)
    # gold-ish ridges only, so white highlights in fangs/eyes don't count as lead
    warm=np.clip((a[...,0]-a[...,2])*6,0,1); lead=ridge*warm
    dist=nd.distance_transform_edt(lead<.42)
    pk=peak_local_max(nd.gaussian_filter(dist,2),min_distance=9,exclude_border=False)
    mk=np.zeros(L.shape,int); mk[tuple(pk.T)]=np.arange(1,len(pk)+1)
    lab=watershed(lead-.02*np.minimum(dist,20),mk)
    ids=np.arange(1,lab.max()+1)
    if n in FACE:
        pm=Image.new('L',(W,H)); ImageDraw.Draw(pm).polygon(FACE[n],fill=255)
        m=nd.gaussian_filter(np.asarray(pm)/255.,1)*np.clip(1-(L-.1)*4,0,1)*(1-lead)
        yy,xx=np.mgrid[0:H,0:W]; g=.75+.45*np.clip((xx/W-.5)*3,0,1)
        streak=nd.gaussian_filter(np.random.default_rng(3).normal(0,1,L.shape),(14,3)); streak=1+.16*streak/streak.std()
        a=np.clip(a+(m*g*streak)[...,None]*np.array([.30,.19,.075]),0,1); L=lum(a)
    mean=nd.mean(L,lab,ids); M=np.concatenate([[0],mean])[lab]
    # unlit: light no longer comes through, only faint grey tone + texture; lead goes dull silver
    glass=.06+.25*M**.7+.30*np.clip(L-M,-.12,.2)*.6
    off=glass*(1-lead)+lead*(.27+.62*L)
    off=np.clip(off,0,1)[...,None]*np.array([.97,1.0,1.07])
    s=lambda x:Image.fromarray((np.clip(x,0,1)*255).astype('uint8'))
    s(a).save(f'page/img/{n}-lit.webp',quality=80,method=6); s(off).save(f'page/img/{n}-off.webp',quality=72,method=6)
    # order map: panes by distance from the middle of the art with a little jitter (0..170), lead lines last (175..255)
    c=np.array(nd.center_of_mass(np.ones_like(L),lab,ids)); r=np.hypot(c[:,0]-H*.47,(c[:,1]-W*.5)*1.1)
    r=r/r.max()*150+np.random.default_rng(int(n)).uniform(0,20,len(r)); O=np.concatenate([[0],r])[lab]
    yy,xx=np.mgrid[0:H,0:W]; d=np.hypot(yy-H*.47,xx-W*.5); O=np.where(lead>.45,175+d/d.max()*80,O)
    b=io.BytesIO(); s(O[::3,::3]/255).quantize(48).save(b,'PNG',optimize=True)
    rng=np.random.default_rng(1).uniform(.15,1,(len(ids)+1,3)); v=rng[lab]*(1-lead[...,None])+lead[...,None]
    s(v).save(f'work/panes-{n}.png')
    print(n,'panes',len(ids),'map KB',len(b.getvalue())//1024)
    return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
if __name__=='__main__':
    from multiprocessing import Pool
    ns=sys.argv[1:] or ['1','25']
    import os
    old=json.load(open('src/maps.json')) if os.path.exists('src/maps.json') else {}
    with Pool(min(4,len(ns))) as p: old.update(zip(ns,p.map(run,ns)))
    json.dump(old,open('src/maps.json','w'))
