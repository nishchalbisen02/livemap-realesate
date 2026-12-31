from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,cv2
from scipy import ndimage as ndi
F='/tmp/nb/fonts/'
sc=Image.open('new-year-sweet-note/gemini-scene.png').convert('RGB');W,H=sc.size;K=W/1598;print(W,H,K)
a=cv2.cvtColor(np.array(sc),cv2.COLOR_RGB2BGR)
# 1. remove Gemini sparkles
m=np.zeros(a.shape[:2],np.uint8)
import math
for cx,cy,r in [(1550,1999,52),(1678,2128,52)]:
    pts=[]
    for i in range(8):
        rr=r if i%2==0 else r*0.36;t=-math.pi/2+i*math.pi/4
        pts.append((cx+rr*math.cos(t),cy+rr*math.sin(t)))
    cv2.fillPoly(m,[np.array(pts,np.int32)],255)
m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
src=a.copy();inp=cv2.inpaint(a,m,4,cv2.INPAINT_TELEA).astype(np.float32)
# add grain matched to surroundings
rng=np.random.default_rng(1)
ring=(cv2.dilate(m,np.ones((41,41),np.uint8))>0)&(m==0)
hf=src.astype(np.float32)-cv2.GaussianBlur(src.astype(np.float32),(0,0),2)
sd=hf[ring].std()
inp=inp+rng.normal(0,sd*0.9,inp.shape).astype(np.float32)[...,:1]
fm=cv2.GaussianBlur(m,(0,0),2.5).astype(np.float32)[...,None]/255
a=(src*(1-fm)+inp*fm).clip(0,255).astype(np.uint8)
sc=Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB))
# 2. real jar cutout
jar=Image.open('client-originals-2026-12-28/spreads/almond-tall-white-bg_IMG_3693.jpg').convert('RGB')
ja=np.array(jar).astype(int)
nonwhite=(ja.min(2)<246)
nonwhite=ndi.binary_fill_holes(ndi.binary_closing(nonwhite,iterations=3));nonwhite=ndi.binary_opening(nonwhite,iterations=3)
sat=ja.max(2)-ja.min(2);brown=sat>35
for x in range(nonwhite.shape[1]):
    r=np.where(brown[:,x])[0]
    if len(r):nonwhite[r.max()+3:,x]=False
    else:nonwhite[:,x]=nonwhite[:,x]
nonwhite=ndi.binary_opening(nonwhite,iterations=2)
lab,n=ndi.label(nonwhite);sizes=ndi.sum(nonwhite,lab,range(1,n+1));k=np.argmax(sizes)+1
mask=(lab==k)
ys,xs=np.where(mask);box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
al=cv2.GaussianBlur(mask.astype(np.uint8)*255,(0,0),1.2)
jr=jar.crop(box);alc=Image.fromarray(al).crop(box)
# target: cover old jar bbox
tx0,ty0,tx1,ty1=[int(v*K) for v in (158,452,656,1176)]
th=ty1-ty0;s=th/jr.height
jr2=jr.resize((int(jr.width*s),th),Image.LANCZOS);al2=alc.resize(jr2.size,Image.LANCZOS)
px=int((tx0+tx1)/2-jr2.width/2);py=ty0
# paint over old jar with local table colour first (inpaint old jar region)
old=np.zeros((H,W),np.uint8);old[ty0-4:ty1+4,tx0-6:tx1+6]=255
base=cv2.inpaint(cv2.cvtColor(np.array(sc),cv2.COLOR_RGB2BGR),old,9,cv2.INPAINT_TELEA)
base=Image.fromarray(cv2.cvtColor(base,cv2.COLOR_BGR2RGB))
# contact shadow
sh=Image.new('L',(W,H),0);d=ImageDraw.Draw(sh)
d.ellipse((px-10,py+jr2.height-38,px+jr2.width+60,py+jr2.height+30),fill=120)
sh=sh.filter(ImageFilter.GaussianBlur(26))
dark=Image.new('RGB',(W,H),(60,40,25))
base=Image.composite(dark,base,sh.point(lambda v:int(v*0.55)))
base.paste(jr2,(px,py),al2)
img=base
d=ImageDraw.Draw(img)
# 3. text
MAROON=(145,41,45)
hf=ImageFont.truetype(F+'jakarta800.ttf',int(104*K))
lines=["End The Year On","A Sweet Note"]
y=int(200*K)
for l in lines:
    w=d.textlength(l,font=hf);d.text(((W-w)/2,y),l,font=hf,fill=MAROON);y+=int(130*K)
# logo
lg=Image.open('perfect-bite/NOTTASIN-logo-flat-gold-transparent.png').convert('RGBA')
lg=lg.crop(lg.getbbox());lw=int(230*K);lg=lg.resize((lw,int(lg.height*lw/lg.width)),Image.LANCZOS)
img.paste(lg,(W-lw-int(70*K),int(60*K)),lg)
img.save('new-year-sweet-note/nottasin-new-year-post-4x5.png')
img.resize((1080,1350),Image.LANCZOS).save('new-year-sweet-note/nottasin-new-year-post-1080x1350.png')
