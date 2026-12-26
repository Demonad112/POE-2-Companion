"""Gemini picture -> art/<n>.png window crop (180:212). Blue/violet casts go to neutral smoke: blue is Beira's alone.
python3 src/crop.py <folder with <card number>.jpg>"""
import sys,numpy as np
from PIL import Image
# card: (file, scale, left pad, top pad) on a 1600x1884 window. Where a shrunk picture leaves a gap, its own edge is mirrored outwards.
CROP={'5':('5',1,0,0),'26':('26',1,0,0),'4':('4',.88,150,130),'3':('3',.88,104,130),'2':('2',1,0,-60)}
for n,(f,k,px,py) in CROP.items():
    im=Image.open(f'{sys.argv[1]}/{f}.jpg').convert('RGB');W,H=1600,1884;w=round(1600*k);h=round(w*im.height/im.width)
    b=np.asarray(im.resize((w,h),Image.LANCZOS));b=b[max(-py,0):];t=max(py,0)
    b=np.pad(b,((t,max(H-t-len(b),0)),(px,W-w-px),(0,0)),'symmetric')[:H]
    a=np.asarray(Image.fromarray(b).resize((1080,1272),Image.LANCZOS)).astype(float)
    cold=np.clip(a[...,2]-a[...,0],0,None);print(n,'blue pixels before %.2f%%'%((cold>12).mean()*100))
    L=a@np.array([.2126,.7152,.0722]);k=np.clip((a[...,2]-a[...,0]+4)/8,0,1)[...,None]
    a=a*(1-k)+L[...,None]*np.array([1.03,1,.95])*k
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'art/{n}.png')
