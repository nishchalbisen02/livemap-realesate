from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,math
F='/tmp/nb/fonts/'
W,H=1080,1350
CREAM=(244,231,211);MAR=(145,41,45);DMAR=(92,18,24);RED=(142,36,38);GOLD=(220,184,101)
def ft(n,s): return ImageFont.truetype(F+n,s)
AN=lambda s: ft('anton.ttf',s); JX=lambda s: ft('jakarta800.ttf',s); JB=lambda s: ft('jakarta700.ttf',s)
def load(p): return Image.open(p).convert('RGBA')
# ---------- backgrounds ----------
def cmap(t,stops):
    t=np.clip(t,0,1)*(len(stops)-1);i=np.minimum(t.astype(int),len(stops)-2);f=(t-i)[...,None]
    S=np.array(stops,np.float32);return S[i]*(1-f)+S[i+1]*f
def grid(sc=0.5):
    w,h=int(W*sc),int(H*sc);y,x=np.mgrid[0:h,0:w].astype(np.float32);return x/w,y/h,w,h
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def silk(base,stops,seed=0,corners=((0,0),(1,1)),rad=0.62,freq=1.5):
    x,y,w,h=grid()
    u=1.5*x+0.8*y+0.32*np.sin(2*np.pi*(1.3*y+seed))+0.22*np.sin(2*np.pi*(1.9*x+.3+seed*.7))
    t=0.5+0.5*np.sin(2*np.pi*freq*u+seed*3)
    rib=cmap(t**1.5,stops)
    m=np.zeros_like(x)
    for cx,cy in corners:
        d=np.hypot((x-cx)*0.85,(y-cy)*0.62);m=np.maximum(m,1-smooth(0.08,rad*0.72,d))
    img=np.array(base,np.float32)*(1-m[...,None])+rib*m[...,None]
    return Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(2)).convert('RGBA')
def ripple(base,stops,centers=((0.5,-0.02),(0.5,1.02)),rad=0.5,freq=3.2,wob=0.03):
    x,y,w,h=grid()
    m=np.zeros_like(x);tt=np.zeros_like(x)
    for cx,cy in centers:
        d=np.hypot((x-cx)*1.0,(y-cy)*0.55)+wob*np.sin(2*np.pi*(3*x+cy))
        mm=1-smooth(0.15,rad,d);tt=np.where(mm>m,0.5+0.5*np.sin(2*np.pi*freq*d),tt);m=np.maximum(m,mm)
    rib=cmap(tt**1.2,stops)
    img=np.array(base,np.float32)*(1-m[...,None])+rib*m[...,None]
    return Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(2)).convert('RGBA')
MST=[(78,15,21),(145,41,45),(186,60,54),(214,118,78)]
CST=[(244,231,211),(239,217,178),(231,190,152),(208,138,118)]
def bgM(kind,seed=0,**k):
    return silk(MAR,MST,seed,**k) if kind=='silk' else ripple(MAR,MST,**k)
def bgC(kind,seed=0,**k):
    return silk(CREAM,CST,seed,**k) if kind=='silk' else ripple(CREAM,CST,**k)
# ---------- helpers ----------
def sticker(im,h=None,w=None,rot=0,ol=11,shadow=True):
    if h: im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
    elif w: im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS)
    pad=ol+34;can=Image.new('RGBA',(im.width+2*pad,im.height+2*pad),(0,0,0,0));can.paste(im,(pad,pad),im)
    al=can.split()[3].point(lambda v:255 if v>100 else 0);k=ol*2+1;big=al.filter(ImageFilter.MaxFilter(k))
    out=Image.new('RGBA',can.size,(0,0,0,0))
    if shadow:
        sh=Image.new('RGBA',can.size,(0,0,0,0));sh.paste((30,6,8,150),(10,16),big);sh=sh.filter(ImageFilter.GaussianBlur(14));out.alpha_composite(sh)
    out.paste(Image.new('RGBA',can.size,(255,255,255,255)),(0,0),big);out.alpha_composite(can)
    return out.rotate(rot,resample=Image.BICUBIC,expand=True) if rot else out
def put(b,st,cx,cy): b.alpha_composite(st,(int(cx-st.width/2),int(cy-st.height/2))) if True else None
def putc(b,st,cx,cy):
    # allow bleed beyond canvas
    layer=Image.new('RGBA',(W+2*st.width,H+2*st.height),(0,0,0,0));layer.alpha_composite(st,(int(cx-st.width/2)+st.width,int(cy-st.height/2)+st.height))
    b.alpha_composite(layer.crop((st.width,st.height,st.width+W,st.height+H)))
logo=load('../client-originals-2026-12-28/logo/nottasin-logo-gold-wordmark_IMG_3708.png');logo=logo.crop(logo.getbbox())
def addlogo(s,w=190,x=56,y=44,dark=False):
    l=logo.resize((w,int(logo.height*w/logo.width)),Image.LANCZOS)
    if dark:
        sh=Image.new('RGBA',(l.width+80,l.height+80),(0,0,0,0));al=l.split()[3].point(lambda v:int(v*0.75))
        sh.paste((110,28,30,255),(40+3,40+4),al);sh=sh.filter(ImageFilter.GaussianBlur(3))
        s.alpha_composite(sh,(x-40,y-40))
    s.alpha_composite(l,(x,y))
def wrap(d,t,f,mx):
    L=[];c=''
    for w_ in t.split():
        x=(c+' '+w_).strip()
        if d.textlength(x,font=f)<=mx:c=x
        else:L.append(c);c=w_
    L.append(c);return L
def block(d,t,f,x,y,mx,fill,lh,center=None):
    for ln in wrap(d,t,f,mx):
        xx=center-d.textlength(ln,font=f)/2 if center else x
        d.text((xx,y),ln,font=f,fill=fill);y+=lh
    return y
def head(d,items,f,x,y,lh,center=None,shadow=None):
    for t,c in items:
        xx=center-d.textlength(t,font=f)/2 if center else x
        if shadow: d.text((xx+4,y+5),t,font=f,fill=shadow)
        d.text((xx,y),t,font=f,fill=c);y+=lh
    return y
def band(s,text,f,cx,cy,rot,fill,tc,padx=40,pady=14):
    d0=ImageDraw.Draw(Image.new('RGBA',(10,10)));tw=d0.textlength(text,font=f);bb=f.getbbox(text)
    th=bb[3]-bb[1];bw,bh=int(tw+2*padx),int(th+2*pady+10)
    im=Image.new('RGBA',(bw+60,bh+60),(0,0,0,0));sh=Image.new('RGBA',im.size,(0,0,0,0));ImageDraw.Draw(sh).rectangle((30+6,30+10,30+bw+6,30+bh+10),fill=(30,6,8,130))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)));dd=ImageDraw.Draw(im);dd.rectangle((30,30,30+bw,30+bh),fill=fill)
    dd.text((30+padx,30+pady-bb[1]+4),text,font=f,fill=tc)
    im=im.rotate(rot,resample=Image.BICUBIC,expand=True);s.alpha_composite(im,(int(cx-im.width/2),int(cy-im.height/2)))
    return bh
A='assets/';BAR='../bar-cutouts/'
J={n:load(A+n) for n in ['strawberry-jar-clean.png','hazelnut-spread-clean.png','almond-jar.png','millet-muesli-clean.png','milchocs-clean.png','milbites.png','almond-bar-box-clean2.png']}
bars={k:load(BAR+k+'-unwrapped.png') for k in ['almond','almond-fudge','berry','peanut-fudge']}
bars['berry']=bars['berry'].crop(bars['berry'].getbbox())
def save(s,n): s.convert('RGB').save(f'out2/{n}.png')
BODY=JB(30)
