from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,cv2,math,random
F='/tmp/nb/fonts/'
MAROON=(145,41,45);DMAROON=(96,24,30);GOLD=(226,186,108);CREAM=(246,236,218);CHOC=(78,44,32);PINK=(236,170,165);SILVER=(205,205,212);WHITE=(255,255,255)
SS=3
class T:
    def __init__(s,w,h):
        s.w,s.h=w,h;s.im=Image.new('RGBA',(w*SS,h*SS),(0,0,0,0));s.d=ImageDraw.Draw(s.im)
    def _p(s,pts):return [(x*SS,y*SS) for x,y in pts]
    def poly(s,pts,fill,outline=None,ow=0):
        s.d.polygon(s._p(pts),fill=fill)
        if ow:s.d.line(s._p(list(pts)+[pts[0]]),fill=outline or fill,width=int(ow*SS),joint='curve')
    def ell(s,b,fill=None,outline=None,w=0):s.d.ellipse([v*SS for v in b],fill=fill,outline=outline,width=int(w*SS))
    def rr(s,b,r,fill=None,outline=None,w=0):s.d.rounded_rectangle([v*SS for v in b],r*SS,fill=fill,outline=outline,width=int(w*SS))
    def line(s,pts,w,fill):
        s.d.line(s._p(pts),fill=fill,width=int(w*SS),joint='curve')
        r=w*SS/2
        for x,y in (pts[0],pts[-1]):s.d.ellipse((x*SS-r,y*SS-r,x*SS+r,y*SS+r),fill=fill)
    def arc(s,b,a0,a1,w,fill):s.d.arc([v*SS for v in b],a0,a1,fill=fill,width=int(w*SS))
    def text(s,xy,t,font,fill,anchor='mm'):s.d.text((xy[0]*SS,xy[1]*SS),t,font=font,fill=fill,anchor=anchor)
    def font(s,name,size):return ImageFont.truetype(F+name,int(size*SS))
    def done(s):return s.im.resize((s.w,s.h),Image.LANCZOS)
def face(t,cx,cy,sc=1.0,col=CHOC):
    return
    e=14*sc
    for dx in (-34*sc,34*sc):
        t.ell((cx+dx-e/2,cy-e*0.7,cx+dx+e/2,cy+e*0.7),fill=col)
        t.ell((cx+dx-e*0.15,cy-e*0.55,cx+dx+e*0.25,cy-e*0.15),fill=WHITE)
        t.ell((cx+dx*1.55-14*sc,cy+10*sc,cx+dx*1.55+14*sc,cy+26*sc),fill=PINK+(200,))
    t.arc((cx-16*sc,cy-6*sc,cx+16*sc,cy+20*sc),20,160,4.5*sc,col)
def rot(im,a):return im.rotate(a,expand=True,resample=Image.BICUBIC)
def star(col,w=300,hl=False):
    t=T(w,w);cx=cy=w/2;R=w*0.44;pts=[]
    for i in range(10):
        r=R if i%2==0 else R*0.46;a=-math.pi/2+i*math.pi/5;pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    t.poly(pts,col,col,w*0.07)
    if hl:
        lc=tuple(min(255,int(c*1.18+25)) for c in col)
        t.poly([(cx-R*0.34,cy-R*0.12),(cx-R*0.1,cy-R*0.5),(cx+R*0.02,cy-R*0.12)],lc)
    return t.done()
def tag2027(w=520):
    t=T(w,int(w*0.5));h=int(w*0.5)
    t.rr((10,10,w-10,h-10),h*0.18,CREAM)
    t.rr((10,10,w-10,h-10),h*0.18,None,GOLD,5)
    t.ell((w*0.5-h*0.09,28-h*0.02,w*0.5+h*0.09,28+h*0.16),fill=MAROON)
    t.text((w/2,h*0.55),"2027",t.font('anton.ttf',h*0.62),MAROON)
    return t.done()
def clip_tag(w=360):
    t=T(w,w)
    t.rr((60,120,w-40,w-90),24,CREAM);t.rr((60,120,w-40,w-90),24,None,GOLD,5)
    col=(214,176,98)
    t.rr((110,30,190,300),40,None,col,14);t.rr((140,70,160,250),12,None,col,12)
    t.d.rectangle((95*SS,25*SS,205*SS,70*SS),fill=(0,0,0,0)) 
    t.rr((110,30,190,300),40,None,col,14)
    t.d.rectangle((95*SS,200*SS,130*SS,320*SS),fill=(0,0,0,0))
    return rot(t.done(),-32)
def disco(w=440):
    t=T(w,w);c=w/2;R=w*0.46
    t.ell((c-R,c-R,c+R,c+R),fill=(236,226,214))
    rnd=random.Random(4);pal=[CREAM,(240,205,200),(205,120,115),MAROON,(226,186,108),(250,240,228),(180,80,80)]
    n=10;m=16
    for i in range(n):
        la0=-math.pi/2+i*math.pi/n;la1=la0+math.pi/n
        for j in range(m):
            lo0=-math.pi/2+j*math.pi/m*1.0*(2*0.5)*1;lo1=lo0+math.pi/m*2*0.5*1
            lo0=-math.pi+j*2*math.pi/m;lo1=lo0+2*math.pi/m
            def pr(la,lo):
                x=math.cos(la)*math.sin(lo);y=math.sin(la);z=math.cos(la)*math.cos(lo);return (c+R*0.93*x,c+R*0.93*y,z)
            P=[pr(la0,lo0),pr(la0,lo1),pr(la1,lo1),pr(la1,lo0)]
            if min(p[2] for p in P)<0.02:continue
            zc=sum(p[2] for p in P)/4;base=rnd.choice(pal)
            f=0.55+0.5*zc
            col=tuple(max(0,min(255,int(v*f+(1-f)*60))) for v in base)
            gap=0.8
            mx=sum(p[0] for p in P)/4;my=sum(p[1] for p in P)/4
            Q=[(mx+(p[0]-mx)*gap,my+(p[1]-my)*gap) for p in P]
            t.poly(Q,col)
    t.ell((c-R,c-R,c+R,c+R),outline=(255,255,255),w=6)
    t.ell((c-R*0.62,c-R*0.62,c-R*0.32,c-R*0.42),fill=(255,255,255,90))
    return t.done()
def phone(w=360,mode='block'):
    h=int(w*1.6);t=T(w,h)
    t.rr((20,10,w-20,h-10),48,CHOC);t.rr((36,30,w-36,h-30),34,CREAM)
    t.rr((w/2-40,38,w/2+40,56),9,CHOC)
    cx,cy=w/2,h*0.42
    if mode=='block':
        t.ell((cx-92,cy-92,cx+92,cy+92),outline=MAROON,w=24);t.line([(cx-64,cy-64),(cx+64,cy+64)],24,MAROON)
        t.text((cx,h*0.74),"blocked",t.font('jakarta800.ttf',34),MAROON)
    else:
        for i,(y,col) in enumerate(((0.16,MAROON),(0.40,GOLD),(0.64,PINK))):
            t.rr((60,h*y,w-60,h*y+h*0.18),22,col)
            t.ell((72,h*y+12,72+h*0.12,h*y+12+h*0.12),fill=CREAM)
            t.rr((72+h*0.14,h*y+22,w-84,h*y+36),7,CREAM);t.rr((72+h*0.14,h*y+52,w-130,h*y+64),6,CREAM)
    return t.done()
def heart(col=MAROON,w=200):
    t=T(w,w);c=w/2
    pts=[]
    for i in range(0,360,4):
        a=math.radians(i);x=16*math.sin(a)**3;y=-(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))
        pts.append((c+x*w*0.028,c+y*w*0.028+w*0.03))
    t.poly(pts,col,col,w*0.03)
    t.poly([(c-w*0.28,c-w*0.18),(c-w*0.12,c-w*0.27),(c-w*0.2,c-w*0.1)],(255,255,255,150))
    return t.done()
def broken_heart(w=260):
    h=heart(MAROON,w);a=h.copy();b=h.copy()
    ma=Image.new('L',h.size,0);ImageDraw.Draw(ma).polygon([(0,0),(w*0.55,0),(w*0.42,w*0.3),(w*0.58,w*0.5),(w*0.46,w*0.72),(w*0.52,w),(0,w)],fill=255)
    A=Image.new('RGBA',h.size,(0,0,0,0));A.paste(h,(0,0),ma)
    mb=ImageChops_inv(ma);B=Image.new('RGBA',h.size,(0,0,0,0));B.paste(h,(0,0),mb)
    out=Image.new('RGBA',(int(w*1.25),int(w*1.1)),(0,0,0,0))
    out.alpha_composite(rot(A,12),(0,10));out.alpha_composite(rot(B,-12),(int(w*0.16),30))
    return out
def ImageChops_inv(m):
    from PIL import ImageChops;return ImageChops.invert(m)
def dumbbell(w=520):
    h=int(w*0.62);t=T(w,h);cy=h/2
    t.rr((120,cy-24,w-120,cy+24),20,(196,198,206));t.rr((120,cy-24,w-120,cy-6),9,(238,238,244))
    for kx in range(150,w-140,16):t.line([(kx,cy-22),(kx+8,cy+22)],3,(160,162,170))
    for x0,sgn in ((20,1),(w-20,-1)):
        a=x0;b=x0+sgn*70;c2=x0+sgn*135
        t.rr((min(a,b),cy-150,max(a,b),cy+150),34,DMAROON);t.rr((min(b,c2),cy-110,max(b,c2),cy+110),26,(204,170,96))
        t.rr((min(a,b)+10,cy-135,min(a,b)+24,cy+60),7,(255,255,255,120))
    face(t,w/2,cy-80+60,0.9,CHOC)
    return rot(t.done(),-22)
def books(w=460):
    h=int(w*1.05);t=T(w,h)
    cols=[(MAROON,GOLD),(GOLD,MAROON),(DMAROON,PINK)]
    y=h-30
    spans=[(30,w-30,110),(60,w-50,100),(40,w-70,96)]
    for (x0,x1,bh),(c1,c2) in zip(spans,cols):
        t.rr((x0,y-bh,x1,y),16,c1);t.rr((x1-50,y-bh+8,x1-10,y-8),8,CREAM);t.rr((x0+30,y-bh+22,x0+46,y-22),6,c2);t.rr((x0+60,y-bh+22,x0+72,y-22),6,c2)
        y-=bh-4
    face(t,w*0.5,h-90,0.8,CHOC)
    ty=y-10
    t.poly([(w/2,ty-70),(w/2+140,ty-20),(w/2,ty+30),(w/2-140,ty-20)],CHOC,CHOC,6)
    t.poly([(w/2-80,ty),(w/2-80,ty+50),(w/2,ty+78),(w/2+80,ty+50),(w/2+80,ty)],(52,30,22))
    t.line([(w/2+100,ty-8),(w/2+100,ty+60)],7,GOLD);t.ell((w/2+86,ty+56,w/2+114,ty+84),fill=GOLD)
    return t.done()
def bar(w=520):
    h=int(w*0.46);t=T(w,h)
    t.rr((20,30,w-20,h-30),34,MAROON)
    for i in range(7):
        x=w-20-i*9;t.poly([(x,30),(x-18,60),(x,90),(x-18,120)],(0,0,0,0)) if False else None
    t.rr((20,h/2-16,w-20,h/2+16),0,GOLD)
    t.text((w/2,h/2-52),"PROTEIN",t.font('jakarta800.ttf',46),CREAM)
    t.text((w/2,h/2+58),"CHOC ALMOND",t.font('jakarta800.ttf',26),CREAM)
    # torn open end with chocolate bite
    t.poly([(w-120,30),(w-20,30),(w-20,h-30),(w-120,h-30),(w-92,h*0.75),(w-120,h*0.5),(w-92,h*0.28)],(120,70,48))
    for k in range(4):t.ell((w-100+k*18,50+k*28,w-84+k*18,66+k*28),fill=CREAM)
    t.rr((w-150,30,w-120,h-30),6,CREAM)
    return rot(t.done(),-12)
def bowl(w=440):
    h=int(w*0.85);t=T(w,h)
    t.d.pieslice([40*SS,(80-(h-110))*SS,(w-40)*SS,(80+(h-110))*SS],0,180,fill=CREAM)
    t.ell((40,50,w-40,130),fill=(255,251,242));t.ell((60,64,w-60,118),fill=(247,238,222))
    for i,(x,y) in enumerate([(130,88),(200,74),(270,88),(160,100),(240,102),(320,96),(105,96)]):
        t.ell((x-24,y-18,x+24,y+18),outline=GOLD if i%2==0 else (205,150,78),w=11)
    face(t,w/2,h*0.62,1.0,CHOC)
    t.rr((w/2-50,h-26,w/2+50,h-8),8,(225,215,198))
    return t.done()
def apple(w=360):
    t=T(w,w);c=w/2
    t.ell((28,70,w-28,w-14),fill=(176,46,50));t.ell((c-34,56,c+34,92),fill=(0,0,0,0))
    t.ell((c-30,60,c+30,96),fill=(176,46,50))
    t.line([(c,78),(c+8,26)],12,CHOC)
    t.poly([(c+12,44),(c+72,12),(c+112,44),(c+62,74)],(96,140,80))
    face(t,c,c+50,1.0,CHOC)
    return t.done()
def foot(w=200,left=True):
    h=int(w*1.9);t=T(w,h)
    t.ell((w*0.18,h*0.14,w*0.82,h*0.66),fill=CREAM)
    t.ell((w*0.28,h*0.58,w*0.72,h*0.98),fill=CREAM)
    for x,y,r in [(0.22,0.17,0.085),(0.40,0.09,0.09),(0.60,0.075,0.088),(0.77,0.10,0.078),(0.88,0.17,0.065)]:
        t.ell((w*(x-r),h*y-w*r,w*(x+r),h*y+w*r),fill=CREAM)
    im=t.done()
    return im.transpose(Image.FLIP_LEFT_RIGHT) if left else im
def stats_card(w=520):
    h=int(w*0.62);t=T(w,h)
    t.rr((8,8,w-8,h-8),40,CREAM);t.rr((8,8,w-8,h-8),40,None,GOLD,5)
    t.text((w*0.5,h*0.2),"STEPS TODAY",t.font('jakarta800.ttf',34),MAROON)
    t.text((w*0.5,h*0.42),"10,000",t.font('anton.ttf',110),MAROON)
    for i,hh in enumerate((0.3,0.45,0.35,0.6,0.5,0.75,1.0)):
        x=w*0.12+i*w*0.115;t.rr((x,h*0.9-hh*h*0.26,x+w*0.07,h*0.9),9,GOLD if i<6 else MAROON)
    return t.done()
def badge10k(w=260):
    t=T(w,w);c=w/2;pts=[]
    for i in range(32):
        r=c-4 if i%2==0 else c-20;a=i*math.pi/16;pts.append((c+r*math.cos(a),c+r*math.sin(a)))
    t.poly(pts,GOLD,GOLD,6);t.ell((20,20,w-20,w-20),outline=MAROON,w=5)
    t.text((c,c-14),"10K",t.font('anton.ttf',88),MAROON);t.text((c,c+54),"STEPS",t.font('jakarta800.ttf',30),MAROON)
    return rot(t.done(),-12)
def bubble(w=300,kind='comment'):
    t=T(w,int(w*0.9));h=int(w*0.9)
    if kind=='comment':
        t.rr((10,10,w-10,h*0.78),h*0.3,MAROON);t.poly([(w*0.22,h*0.7),(w*0.18,h-10),(w*0.4,h*0.74)],MAROON)
        for i in range(3):t.ell((w*0.3+i*w*0.17-14,h*0.38-14,w*0.3+i*w*0.17+14,h*0.38+14),fill=CREAM)
    else:
        t.rr((10,10,w-10,h*0.8),h*0.4,PINK);hh=heart(MAROON,int(h*0.5));t.im.alpha_composite(hh.resize((int(h*0.5)*SS,int(h*0.5)*SS)),(int((w-h*0.5)/2*SS),int(h*0.18*SS)))
        t.text((w*0.82,h*0.12),"99+",t.font('jakarta800.ttf',34),MAROON)
    return t.done()
def sparkle(col=GOLD,w=110):
    t=T(w,w);c=w/2
    t.poly([(c,2),(c+w*0.12,c-w*0.12),(w-2,c),(c+w*0.12,c+w*0.12),(c,w-2),(c-w*0.12,c+w*0.12),(2,c),(c-w*0.12,c-w*0.12)],col)
    return t.done()
def sticker(im,spr,cx,cy,scale=1.0,angle=0,border=12,shadow=True):
    if scale!=1.0:spr=spr.resize((max(1,int(spr.width*scale)),max(1,int(spr.height*scale))),Image.LANCZOS)
    if angle:spr=rot(spr,angle)
    pad=border*3+40;w,h=spr.width+pad*2,spr.height+pad*2
    L=Image.new('RGBA',(w,h),(0,0,0,0));L.alpha_composite(spr,(pad,pad))
    a=np.array(L.split()[3]);k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(border*2+1,border*2+1))
    d=cv2.dilate(a,k);d=cv2.GaussianBlur(d,(0,0),1.2)
    out=Image.new('RGBA',(w,h),(0,0,0,0))
    if shadow:
        sh=Image.fromarray(d).filter(ImageFilter.GaussianBlur(10));sh=Image.merge('RGBA',(Image.new('L',(w,h),0),)*3+(sh.point(lambda v:int(v*0.35)),))
        out.alpha_composite(sh,(6,14))
    white=Image.merge('RGBA',(Image.new('L',(w,h),255),)*3+(Image.fromarray(d),))
    out.alpha_composite(white);out.alpha_composite(L)
    im.alpha_composite(out,(int(cx-w/2),int(cy-h/2)))

def puff(spr,gain=0.9,spec=0.6):
    a=np.array(spr.split()[3]).astype(np.float32)/255
    rgb=np.array(spr.convert('RGB')).astype(np.float32)
    depth=max(3.0,min(spr.size)*0.045)
    h=cv2.GaussianBlur(a,(0,0),depth)
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)
    sh=gx*0.6+gy*0.8;m=np.abs(sh).max()+1e-6;sh=sh/m
    shade=sh*gain*70
    hl=np.clip((sh-0.55)/0.45,0,1)**1.5*spec*255
    # soft overall top light
    yy=np.linspace(1,0,spr.size[1])[:,None]*np.ones((1,spr.size[0]),np.float32)
    top=(yy-0.5)*26
    out=rgb+(shade+top)[...,None]+hl[...,None]
    o=Image.fromarray(np.clip(out,0,255).astype(np.uint8)).convert('RGBA');o.putalpha(spr.split()[3]);return o
_old_sticker=sticker
def sticker(im,spr,cx,cy,scale=1.0,angle=0,border=12,shadow=True,bevel=True):
    if scale!=1.0:spr=spr.resize((max(1,int(spr.width*scale)),max(1,int(spr.height*scale))),Image.LANCZOS)
    if bevel:spr=puff(spr)
    return _old_sticker(im,spr,cx,cy,1.0,angle,border,shadow)
