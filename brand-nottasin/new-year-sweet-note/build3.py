from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,cv2,math,random
F='/tmp/nb/fonts/'
sc=Image.open('new-year-sweet-note/gemini-scene.png').convert('RGB');W,H=sc.size;K=W/1598
a=cv2.cvtColor(np.array(sc),cv2.COLOR_RGB2BGR)
# --- remove Gemini sparkle (low-freq fill from outside + borrowed high-freq texture)
f=a.astype(np.float32)
for cx,cy,R in [(1678,2128,54),(1550,1999,54)]:
    dy,dx=((-150,-30) if cx>1600 else (-30,0))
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
S=K*1.0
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
for fn,x,y,r in [(star,40,40,16),(snow,150,170,52),(gift,430,150,50),(tree,640,140,48),(snow,880,110,48),(orn,350,170,40),(cane,1000,70,40),(star,1230,200,18),(snow,1320,300,44),(orn,760,230,36),(star,560,40,15),(snow,60,330,34)]:
    if fn is orn: orn(int(x*S),int(y*S),int(r*S),top=0)
    else: fn(int(x*S),int(y*S),int(r*S))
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
stroke(curve((200*k,520*k),(160*k,590*k),(190*k,690*k)),3,9)
stroke(curve((172*k,570*k),(140*k,610*k),(160*k,670*k)),2,6)
stroke(curve((118*k,598*k),(108*k,612*k),(116*k,640*k)),2,5)
stroke(curve((612*k,505*k),(668*k,570*k),(640*k,690*k)),3,10)
stroke(curve((645*k,540*k),(690*k,590*k),(676*k,650*k)),2,6)
stroke(curve((690*k,600*k),(712*k,625*k),(706*k,655*k)),2,5)
# toast (left squiggles + long arc, right arcs)
stroke(sq((300*k,1330*k),(430*k,1280*k),7*k,2.2),3,8)
stroke(sq((285*k,1355*k),(405*k,1310*k),6*k,2.0),2,6)
stroke(curve((330*k,1285*k),(430*k,1190*k),(600*k,1190*k)),3,9)
stroke(curve((1255*k,1490*k),(1330*k,1520*k),(1310*k,1610*k)),3,8)
stroke(curve((1220*k,1530*k),(1280*k,1560*k),(1270*k,1620*k)),2,6)
stroke(curve((1190*k,1575*k),(1230*k,1590*k),(1228*k,1630*k)),2,5)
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
y1=int(H*0.135)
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
out.save('new-year-sweet-note/nottasin-new-year-post-v3-4x5.png')
out.resize((1080,1350),Image.LANCZOS).save('new-year-sweet-note/nottasin-new-year-post-v3-1080x1350.png')
