from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,cv2,math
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
img=sc
# 3. design layer (matches reference layout)
import random
ov=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(ov)
def star4(cx,cy,r,col,wd=3):
    od.line([(cx-r,cy),(cx+r,cy)],fill=col,width=wd);od.line([(cx,cy-r),(cx,cy+r)],fill=col,width=wd)
def snow(cx,cy,r,col,wd=3):
    for k in range(3):
        t=math.pi/3*k;od.line([(cx-r*math.cos(t),cy-r*math.sin(t)),(cx+r*math.cos(t),cy+r*math.sin(t))],fill=col,width=wd)
def gift(cx,cy,r,col,wd=3):
    od.rectangle((cx-r,cy-r*0.6,cx+r,cy+r),outline=col,width=wd);od.line([(cx,cy-r*0.6),(cx,cy+r)],fill=col,width=wd)
    od.line([(cx-r,cy-r*0.1),(cx+r,cy-r*0.1)],fill=col,width=wd);od.ellipse((cx-r*0.5,cy-r*1.1,cx,cy-r*0.6),outline=col,width=wd);od.ellipse((cx,cy-r*1.1,cx+r*0.5,cy-r*0.6),outline=col,width=wd)
def orn(cx,cy,r,col,wd=3):
    od.line([(cx,cy-r*2),(cx,cy-r)],fill=col,width=wd);od.ellipse((cx-r,cy-r,cx+r,cy+r),outline=col,width=wd);od.line([(cx-r,cy),(cx+r,cy)],fill=col,width=wd)
def bell(cx,cy,r,col,wd=3):
    od.arc((cx-r,cy-r,cx+r,cy+r),180,360,fill=col,width=wd);od.line([(cx-r,cy),(cx-r*1.2,cy+r*0.8)],fill=col,width=wd);od.line([(cx+r,cy),(cx+r*1.2,cy+r*0.8)],fill=col,width=wd);od.line([(cx-r*1.2,cy+r*0.8),(cx+r*1.2,cy+r*0.8)],fill=col,width=wd);od.ellipse((cx-6,cy+r*0.95,cx+6,cy+r*0.95+12),outline=col,width=wd)
IC=(255,255,255,70);k=K
for fn,x,y,r in [(snow,90,110,34),(gift,330,130,36),(orn,610,170,30),(snow,880,100,34),(star4,200,300,22),(bell,500,70,28),(star4,1180,300,22),(orn,1090,140,30),(snow,760,300,26)]:
    fn(int(x*k),int(y*k),int(r*k),IC,max(2,int(3*k)))
def squiggle(p0,p1,amp=10,waves=3,col=(255,255,255,235),wd=7):
    x0,y0=p0;x1,y1=p1;L=math.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/L,(y1-y0)/L;nx,ny=-uy,ux
    pts=[(x0+ux*L*t+nx*amp*math.sin(t*waves*2*math.pi),y0+uy*L*t+ny*amp*math.sin(t*waves*2*math.pi)) for t in [i/60 for i in range(61)]]
    od.line(pts,fill=col,width=wd,joint='curve')
def arcline(cx,cy,r,a0,a1,wd=7,col=(255,255,255,235)):
    od.arc((cx-r,cy-r,cx+r,cy+r),a0,a1,fill=col,width=wd)
# jar doodles (jar bbox ~ x185-726,y513-1310 @1790)
for dr in (0,26):
    arcline(455,860,360+dr,198,230,wd=int(7*k))   # left of jar
    arcline(455,860,360+dr,310,344,wd=int(7*k))   # right of jar
# toast doodles
for i,(dx,dy) in enumerate([(0,0),(-14,26),(-28,52)]):
    squiggle((350+dx,1560+dy),(520+dx,1500+dy),amp=9,waves=2,wd=int(7*k))
for i,dy in enumerate([0,24]):
    arcline(1320,1900+0,120+dy,40,95,wd=int(7*k))
ov=ov.filter(ImageFilter.GaussianBlur(0.8))
img=img.convert('RGBA');img.alpha_composite(ov);img=img.convert('RGB');d=ImageDraw.Draw(img)
# heading, right aligned like reference
MAROON=(145,41,45);BROWN=(88,48,34)
rx=W-int(90*K)
f1=ImageFont.truetype(F+'jakarta800.ttf',int(112*K));f2=ImageFont.truetype(F+'jakarta800.ttf',int(112*K))
y=int(215*K)
for l,f,c in [("End The Year On",f1,MAROON),("A Sweet Note",f2,BROWN)]:
    w=d.textlength(l,font=f);d.text((rx-w,y),l,font=f,fill=c);y+=int(122*K)
lg=Image.open('perfect-bite/NOTTASIN-logo-flat-gold-transparent.png').convert('RGBA')
lg=lg.crop(lg.getbbox());lw=int(230*K);lg=lg.resize((lw,int(lg.height*lw/lg.width)),Image.LANCZOS)
img.paste(lg,(W-lw-int(70*K),int(40*K)),lg)
img.save('new-year-sweet-note/nottasin-new-year-post-4x5.png')
img.resize((1080,1350),Image.LANCZOS).save('new-year-sweet-note/nottasin-new-year-post-1080x1350.png')
