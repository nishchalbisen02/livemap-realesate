from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import math
F='/tmp/nb/fonts/'
W,H=1080,1350
CREAM=(244,231,211);MAR=(145,41,45);RED=(142,36,38);GOLD=(220,184,101)
def ft(n,s): return ImageFont.truetype(F+n,s)
AN=lambda s: ft('anton.ttf',s); JX=lambda s: ft('jakarta800.ttf',s); JB=lambda s: ft('jakarta700.ttf',s)
A='assets/'; BAR='../bar-cutouts/'
def load(p): return Image.open(p).convert('RGBA')
def sticker(im,h=None,w=None,rot=0,ol=11,shadow=True):
    if h: im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
    elif w: im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS)
    pad=ol+30
    can=Image.new('RGBA',(im.width+2*pad,im.height+2*pad),(0,0,0,0));can.paste(im,(pad,pad),im)
    al=can.split()[3].point(lambda v:255 if v>100 else 0)
    k=ol*2+1;big=al.filter(ImageFilter.MaxFilter(k if k%2 else k+1))
    out=Image.new('RGBA',can.size,(0,0,0,0))
    if shadow:
        sh=Image.new('RGBA',can.size,(0,0,0,0));sh.paste((40,10,10,120),(8,14),big);sh=sh.filter(ImageFilter.GaussianBlur(12));out.alpha_composite(sh)
    wh=Image.new('RGBA',can.size,(255,255,255,255));out.paste(wh,(0,0),big)
    out.alpha_composite(can)
    return out.rotate(rot,resample=Image.BICUBIC,expand=True) if rot else out
def put(base,st,cx,cy): base.alpha_composite(st,(int(cx-st.width/2),int(cy-st.height/2)))
def base(bg):
    s=Image.new('RGBA',(W,H),bg+(255,));return s
logo=load('../client-originals-2026-12-28/logo/nottasin-logo-gold-wordmark_IMG_3708.png');logo=logo.crop(logo.getbbox())
def addlogo(s,w=190,x=56,y=48):
    l=logo.resize((w,int(logo.height*w/logo.width)),Image.LANCZOS);s.alpha_composite(l,(x,y))
def wrap(d,t,f,mx):
    L=[];c=''
    for w_ in t.split():
        x=(c+' '+w_).strip()
        if d.textlength(x,font=f)<=mx:c=x
        else:L.append(c);c=w_
    L.append(c);return L
def block(d,t,f,x,y,mx,fill,lh,center=False):
    for ln in wrap(d,t,f,mx):
        xx=x+(mx-d.textlength(ln,font=f))/2 if center else x
        d.text((xx,y),ln,font=f,fill=fill);y+=lh
    return y
def lines(d,items,f,x,y,lh,center=None):
    for t,c in items:
        xx=x if center is None else center-d.textlength(t,font=f)/2
        d.text((xx,y),t,font=f,fill=c);y+=lh
    return y
J={n:load(A+n) for n in ['strawberry-jar-clean.png','hazelnut-spread-clean.png','almond-jar.png','millet-muesli-clean.png','milchocs-clean.png','almond-bar-box-clean2.png']}
bars={k:load(BAR+k+'-unwrapped.png') for k in ['almond','almond-fudge','berry','peanut-fudge']}
bars['berry']=bars['berry'].crop(bars['berry'].getbbox())
def save(s,n): s.convert('RGB').save(f'out/{n}.png')

# 1 cover
s=base(MAR);d=ImageDraw.Draw(s);addlogo(s)
d.text((60,210),'NOTTA SIN.',font=ft('jakarta800.ttf',38),fill=CREAM)
d.text((52,240),'2026',font=AN(290),fill=CREAM)
d.text((52,535),'UNWRAPPED.',font=AN(170),fill=GOLD)
block(d,"New products. Unexpected favourites. A few challenges. And a whole lot of chocolate.",JB(30),60,775,700,CREAM,42)
items=[('hazelnut-spread-clean.png',290,-7,110),('millet-muesli-clean.png',320,-4,320),('almond-jar.png',290,5,770),('milchocs-clean.png',320,8,965),('strawberry-jar-clean.png',320,-2,545)]
for n,h,r,cx in items: put(s,sticker(J[n],h=h,rot=r),cx,1060)
put(s,sticker(J['almond-bar-box-clean2.png'],w=330,rot=-2),540,1205)
save(s,'slide-01-cover')

# 2 bars
s=base(CREAM);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[('WE RAISED',RED),('THE BAR.',RED),('LITERALLY.',MAR)],AN(130),60,180,140)
block(d,"We wanted to create nutrition bars that tasted like an indulgence, not a compromise. In August, we made it happen with four delicious variants.",JB(28),60,y+34,820,RED,38)
pos=[('almond','CHOCO ALMOND',290,860,-5),('almond-fudge','ALMOND FUDGE',790,850,4),('berry','CHOCO BERRY',290,1150,3),('peanut-fudge','PEANUT FUDGE',790,1140,-4)]
for k,cap,cx,cy,r in pos:
    put(s,sticker(bars[k],w=290,rot=r,ol=9),cx,cy)
    d=ImageDraw.Draw(s);d.text((cx-d.textlength(cap,font=AN(34))/2,cy+112),cap,font=AN(34),fill=RED)
save(s,'slide-02-bars')

# 3 trio
s=base(MAR);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[('THREE TURNED',CREAM),('OUT TO BE',CREAM),('BETTER THAN ONE.',GOLD)],AN(115),60,170,125)
block(d,"Our Rebel Trio emerged as your top pick. Apparently, choosing just one flavour was overrated!",JB(30),60,y+34,820,CREAM,42)
put(s,sticker(J['hazelnut-spread-clean.png'],h=470,rot=-7),230,1050)
put(s,sticker(J['almond-jar.png'],h=470,rot=7),850,1050)
put(s,sticker(J['strawberry-jar-clean.png'],h=540),540,1030)
save(s,'slide-03-trio')

# 4 plot twist
s=base(CREAM);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[('2026 HAD A',RED),('BERRY INTERESTING',MAR),('PLOT TWIST.',RED)],AN(112),60,170,122)
block(d,"Who would have thought that Choco Strawberry would outsell Choco Hazelnut on our website? You surprised us!",JB(30),60,y+34,820,RED,42)
put(s,sticker(J['strawberry-jar-clean.png'],h=520,rot=-4),330,1040)
put(s,sticker(J['hazelnut-spread-clean.png'],h=400,rot=6),810,1100)
d=ImageDraw.Draw(s);d.ellipse((545,860,665,980),fill=MAR,outline=(255,255,255),width=8);d.text((605-d.textlength('VS',font=AN(62))/2,876),'VS',font=AN(62),fill=CREAM)
save(s,'slide-04-twist')

# 5 behind the scenes
s=base(MAR);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[('NOT EVERYTHING',CREAM),('WORKED THE',CREAM),('FIRST TIME.',GOLD)],AN(105),60,160,115)
y=block(d,"Creating delicious food without added sugar is easier said than done.",JX(30),60,y+30,900,CREAM,40)
block(d,"Some recipes took us back to the drawing board. Others took us back to the kitchen. But compromising on taste was never an option.",JB(27),60,y+10,620,CREAM,37)
def ph(path,box,w,rot):
    im=Image.open(path).convert('RGBA').crop(box);im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS)
    return sticker(im,rot=rot,ol=14)
put(s,ph('drive-bts-photos/bar-coating-1.jpg',(100,330,1000,1330),400,-4),270,1060)
put(s,ph('drive-bts-photos/berry-bar-ready-to-be-coated.jpg',(0,500,899,1399),360,5),720,1100)
save(s,'slide-05-bts')

# 7 (option B) chocolate vs sugar
s=base(CREAM);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[('OUR LONGEST',RED),('RELATIONSHIP?',RED),('CHOCOLATE.',MAR)],AN(112),60,170,122)
y=lines(d,[('OUR BIGGEST DISAGREEMENT?',RED),('ADDED SUGAR.',MAR)],AN(54),60,y+34,64)
block(d,"Some things just aren't meant to be together.",JB(30),60,y+14,820,RED,42)
put(s,sticker(J['almond-bar-box-clean2.png'],w=500,rot=-3),400,1090)
put(s,sticker(bars['peanut-fudge'],w=260,rot=8,ol=9),860,990)
put(s,sticker(bars['berry'],w=270,rot=-6,ol=9),860,1190)
save(s,'slide-07-chocolate')

# 9 promise
s=base(MAR);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[("A LOT CHANGED IN 2026.",CREAM),("ONE THING DIDN'T.",GOLD)],AN(66),60,170,76)
y=lines(d,[('NO ADDED',CREAM),('SUGAR.',GOLD),('NO PALM OIL.',CREAM),('NO COMPROMISE',CREAM),('ON TASTE.',GOLD)],AN(150),56,y+30,160)
d.text((60,min(y+20,1262)),"And we're taking that promise into 2027.",font=JB(30),fill=CREAM)
save(s,'slide-09-promise')

# 10 thank you
s=base(CREAM);d=ImageDraw.Draw(s);addlogo(s)
y=lines(d,[('THANK YOU FOR',RED),('BELIEVING IN',RED),('OUR REBELLION.',MAR)],AN(110),60,170,120)
y=block(d,"For every order, every review, every recommendation and every bite. We're just getting started.",JB(30),60,y+34,820,RED,42)
d.text((60,y+20),'With love,',font=JB(30),fill=RED);d.text((60,y+60),'Team Notta Sin',font=JX(40),fill=MAR)
for n,h,r,cx in [('hazelnut-spread-clean.png',330,-6,150),('strawberry-jar-clean.png',330,-3,370),('almond-jar.png',330,4,590),('millet-muesli-clean.png',340,6,800),('milchocs-clean.png',335,9,985)]:
    put(s,sticker(J[n],h=h-30,rot=r),cx,1150)
save(s,'slide-10-thankyou')
