from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,cv2,math,random
F='/tmp/nb/fonts/'
sc=Image.open('new-year-sweet-note/gemini-story-scene-b-fixed.png').convert('RGB');W,H=sc.size;K=W/1790*1.0
a=cv2.cvtColor(np.array(sc),cv2.COLOR_RGB2BGR)
# --- remove Gemini sparkle (low-freq fill from outside + borrowed high-freq texture)
f=a.astype(np.float32)
for cx,cy,R in [(1400,2576,52),(1272,2446,52)]:
    dy,dx=(-120,-60)
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]
    X=(xx-cx)/R;Y=(yy-cy)/R
    star=((np.abs(X)**0.6+np.abs(Y)**0.6)<=1.0).astype(np.uint8)
    mk=cv2.dilate(star,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    ok=(1-mk).astype(np.float32)
    y0,y1,x0,x1=cy-110,cy+110,cx-110,cx+100
    sub=f[y0:y1,x0:x1];okc=ok[y0:y1,x0:x1]
    low=cv2.GaussianBlur(sub*okc[...,None],(0,0),9)/np.maximum(cv2.GaussianBlur(okc,(0,0),9)[...,None],1e-3)
    # borrow texture from patch 150px above-left (same floor)
    pt=f[y0+dy:y1+dy,x0+dx:x1+dx];hp=pt-cv2.GaussianBlur(pt,(0,0),5)
    fill=low+hp*0.9
    fm=cv2.GaussianBlur(mk[y0:y1,x0:x1].astype(np.float32),(0,0),3)[...,None]
    fm=np.clip(fm*1.15,0,1)
    f[y0:y1,x0:x1]=sub*(1-fm)+fill*fm
a=f.clip(0,255).astype(np.uint8)
Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB)).crop((1450,1900,1790,2240)).resize((680,680)).save('/tmp/nb/b.png')
img=Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB)).convert('RGBA')
# --- top tint like reference (darker greige so cream text reads)
g=np.zeros((H,W,4),np.uint8);grad=np.clip(1-np.arange(H)/(H*0.30),0,1)**1.3
g[...,0]=150;g[...,1]=128;g[...,2]=100;g[...,3]=(grad*150)[:,None].astype(np.uint8)
img.alpha_composite(Image.fromarray(g))
ov=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(ov)
S=0.95
IC=(245,238,225,95);wd=max(3,int(3.2*S))
def snow(cx,cy,r):
    for k in range(3):
        t=math.pi/3*k;dx,dy=r*math.cos(t),r*math.sin(t);od.line([(cx-dx,cy-dy),(cx+dx,cy+dy)],fill=IC,width=wd)
        for s_ in (-1,1):
            bx,by=cx+dx*0.6*s_,cy+dy*0.6*s_
            for sg in (-1,1):
                t2=t+sg*0.9;od.line([(bx,by),(bx+r*0.3*math.cos(t2)*s_,by+r*0.3*math.sin(t2)*s_)],fill=IC,width=wd)
def gift(cx,cy,r):
    od.rectangle((cx-r,cy-r*0.5,cx+r,cy+r),outline=IC,width=wd);od.rectangle((cx-r*1.1,cy-r*0.85,cx+r*1.1,cy-r*0.5),outline=IC,width=wd)
    od.line([(cx,cy-r*0.85),(cx,cy+r)],fill=IC,width=wd)
    od.arc((cx-r*0.7,cy-r*1.4,cx,cy-r*0.8),0,360,fill=IC,width=wd);od.arc((cx,cy-r*1.4,cx+r*0.7,cy-r*0.8),0,360,fill=IC,width=wd)
def orn(cx,cy,r,top=0):
    od.line([(cx,top),(cx,cy-r*1.2)],fill=IC,width=wd);od.rectangle((cx-r*0.3,cy-r*1.3,cx+r*0.3,cy-r*1.0),outline=IC,width=wd)
    od.ellipse((cx-r,cy-r,cx+r,cy+r),outline=IC,width=wd);od.arc((cx-r*0.6,cy-r*0.6,cx+r*0.6,cy+r*0.6),200,340,fill=IC,width=wd)
def tree(cx,cy,r):
    for i in range(3):
        y0=cy-r+i*r*0.7;od.polygon([(cx,y0),(cx-r*(0.5+i*0.25),y0+r*0.9),(cx+r*(0.5+i*0.25),y0+r*0.9)],outline=IC,width=wd)
    od.rectangle((cx-r*0.12,cy+r*1.1,cx+r*0.12,cy+r*1.4),outline=IC,width=wd)
def cane(cx,cy,r):
    od.line([(cx,cy+r*1.5),(cx,cy-r*0.6)],fill=IC,width=wd*2);od.arc((cx-r*0.6,cy-r*1.2,cx+r*0.6,cy-r*0.0),180,360,fill=IC,width=wd*2)
def star(cx,cy,r):
    od.line([(cx-r,cy),(cx+r,cy)],fill=IC,width=wd);od.line([(cx,cy-r),(cx,cy+r)],fill=IC,width=wd)
    q=r*0.45;od.line([(cx-q,cy-q),(cx+q,cy+q)],fill=IC,width=wd);od.line([(cx-q,cy+q),(cx+q,cy-q)],fill=IC,width=wd)
for fn,x,y,r in [(star,50,60,18),(snow,200,250,62),(orn,420,300,48),(gift,580,200,58),(tree,790,230,56),(snow,1000,330,56),(cane,900,90,44),(star,1430,330,20),(snow,80,470,40),(star,700,70,16),(snow,1350,470,48)]:
    if fn is orn: orn(int(x),int(y),int(r*S),top=0)
    else: fn(int(x),int(y),int(r*S))
ov=ov.filter(ImageFilter.GaussianBlur(0.7));img.alpha_composite(ov)
# --- hand-drawn doodles (white strokes, varied width)
dv=Image.new('RGBA',(W*2,H*2),(0,0,0,0));dd=ImageDraw.Draw(dv)
WH=(255,255,255,245)
def stroke(pts,w0=3,w1=9,col=WH):
    n=len(pts)
    for i in range(n-1):
        t=i/(n-1);w=w0+(w1-w0)*math.sin(math.pi*t)
        dd.line([(pts[i][0]*2,pts[i][1]*2),(pts[i+1][0]*2,pts[i+1][1]*2)],fill=col,width=int(w*2*S/1.0))
def curve(p0,c,p1,n=40):
    return [((1-t)**2*p0[0]+2*(1-t)*t*c[0]+t*t*p1[0],(1-t)**2*p0[1]+2*(1-t)*t*c[1]+t*t*p1[1]) for t in [i/n for i in range(n+1)]]
def sq(p0,p1,amp,waves,n=60):
    L=math.hypot(p1[0]-p0[0],p1[1]-p0[1]);ux,uy=(p1[0]-p0[0])/L,(p1[1]-p0[1])/L
    return [(p0[0]+ux*L*t-uy*amp*math.sin(t*waves*2*math.pi),p0[1]+uy*L*t+ux*amp*math.sin(t*waves*2*math.pi)) for t in [i/n for i in range(n+1)]]
k=K
# jar (1598 coords): left & right of rim
stroke(curve((175,935),(130,1000),(165,1090)),4,11)
stroke(curve((140,960),(105,1000),(125,1055)),2.5,7)
stroke(curve((95,985),(82,1000),(92,1030)),2,5)
stroke(curve((600,925),(650,985),(625,1090)),4,11)
stroke(curve((635,945),(680,990),(660,1050)),2.5,7)
stroke(curve((685,990),(705,1010),(700,1035)),2,5)
stroke(sq((190,1850),(350,1790),9,2.2),4,9)
stroke(sq((170,1885),(320,1835),8,2.0),3,7)
stroke(curve((250,1740),(330,1640),(520,1610)),4,10)
stroke(curve((1300,2150),(1380,2190),(1355,2300)),4,9)
stroke(curve((1260,2200),(1320,2230),(1310,2290)),3,7)
stroke(curve((1230,2250),(1270,2270),(1268,2310)),2.5,6)
dv=dv.resize((W,H),Image.LANCZOS);img.alpha_composite(dv)
d=ImageDraw.Draw(img)
# --- heading: right aligned, two tones like reference
MAROON=(145,41,45);CREAM=(244,231,211)
def fit(txt,fontfile,target):
    sz=100
    while True:
        f=ImageFont.truetype(F+fontfile,sz)
        if d.textlength(txt,font=f)>=target:return f
        sz+=2
rx=int(W*0.935);f1=fit("END THE YEAR ON",'jakarta800.ttf',int(W*0.62))
t1="START THE YEAR ON";w1=d.textlength(t1,font=f1)
y1=560
d.text((rx-w1,y1),t1,font=f1,fill=MAROON)
f2=ImageFont.truetype(F+'jakarta700.ttf',f1.size)
t2="A SWEET NOTE";w2=d.textlength(t2,font=f2)
y2=y1+int(f1.size*1.12)
d.text((rx-w2,y2),t2,font=f2,fill=CREAM)
# party hat-free: small gold star accent before line 1
# --- logo top right
lg=Image.open('perfect-bite/NOTTASIN-logo-flat-gold-transparent.png').convert('RGBA')
lg=lg.crop(lg.getbbox());lw=int(W*0.15);lg=lg.resize((lw,int(lg.height*lw/lg.width)),Image.LANCZOS)
img.alpha_composite(lg,(int(W*0.845)-lw//2,int(H*0.022)))
out=img.convert('RGB')
out.save('new-year-sweet-note/nottasin-new-year-story-1512x2688.png')
out.resize((1080,1920),Image.LANCZOS).save('new-year-sweet-note/nottasin-new-year-story-1080x1920.png')
