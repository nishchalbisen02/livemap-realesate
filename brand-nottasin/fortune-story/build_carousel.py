from PIL import Image,ImageDraw,ImageFont,ImageFilter
F='/tmp/nb/fonts/'
W,H=1080,1920
CREAM=(244,231,211);BURG=(142,36,38)
P=[('01','strawberry-jar-clean.png',"Life's about to get sweeter. And no, you don't have to feel guilty about it."),
('02','millet-muesli-clean.png',"Your glow-up will be powered by protein. Obviously."),
('03','almond-bar-box-clean2.png',"2027: Less overthinking, more protein-ing."),
('04','hazelnut-spread-clean.png',"Expect more sweet moments and fewer bitter endings.")]
def ft(n,s): return ImageFont.truetype(F+n,s)
def wrap(d,t,f,mx):
    ws=t.split();L=[];c=''
    for w in ws:
        x=(c+' '+w).strip()
        if d.textlength(x,font=f)<=mx:c=x
        else:L.append(c);c=w
    L.append(c);return L
def prod(path,h,maxw=None):
    im=Image.open(path).convert('RGBA');w=int(im.width*h/im.height)
    if maxw and w>maxw: h=int(h*maxw/w);w=maxw
    return im.resize((w,h),Image.LANCZOS)
def put(base,im,cx,top):
    x=int(cx-im.width/2)
    sh=Image.new('RGBA',base.size,(0,0,0,0));d=ImageDraw.Draw(sh)
    if im.width>im.height:
        x0=x;W_=im.width;Hh=im.height
        for fx0,fx1,fy in [(0.02,0.42,0.79),(0.42,0.97,0.93)]:
            d.ellipse((x0+W_*fx0,top+Hh*fy-8,x0+W_*fx1,top+Hh*fy+12),fill=(60,25,18,150))
    else:
        bw=im.width*0.46;by=top+im.height-6
        d.ellipse((cx-bw,by-14,cx+bw,by+18),fill=(70,30,20,95))
    sh=sh.filter(ImageFilter.GaussianBlur(9));base.alpha_composite(sh)
    base.alpha_composite(im,(x,top))
def spaced(d,txt,f,cx,y,sp):
    wd=sum(d.textlength(c,font=f)+sp for c in txt)-sp;x=cx-wd/2
    for c in txt: d.text((x,y),c,font=f,fill=BURG);x+=d.textlength(c,font=f)+sp
logo=Image.open('../client-originals-2026-12-28/logo/nottasin-logo-gold-wordmark_IMG_3708.png').convert('RGBA');logo=logo.crop(logo.getbbox())
def addlogo(base,w,y):
    l=logo.resize((w,int(logo.height*w/logo.width)),Image.LANCZOS);base.alpha_composite(l,(W//2-w//2,y))
# slide 1
s=Image.new('RGBA',(W,H),CREAM+(255,));d=ImageDraw.Draw(s)
spaced(d,'PICK YOUR',ft('jakarta700.ttf',40),W/2,258,9)
sz=130
while True:
    f2=ft('jakarta800.ttf',sz)
    if d.textlength('Fortune for 2027',font=f2)<=930: break
    sz-=2
d.text((W/2-d.textlength('Fortune for 2027',font=f2)/2,300),'Fortune for 2027',font=f2,fill=BURG)
print('heading size',sz)
fn=ft('jakarta800.ttf',50)
cols=[270,810];rows=[(540,598),(1075,1133)]
for i,(n,pth,tx) in enumerate(P):
    cx=cols[i%2];ny,py=rows[i//2]
    d.text((cx-d.textlength(n,font=fn)/2,ny),n,font=fn,fill=BURG)
    im=prod(pth,430,480);py2=py+(430-im.height)//2 if im.height<430 else py;put(s,im,cx,py2);d=ImageDraw.Draw(s)
addlogo(s,230,1590)
s.convert('RGB').save('carousel-1.png')
# slides 2-5
for i,(n,pth,tx) in enumerate(P):
    s=Image.new('RGBA',(W,H),CREAM+(255,));d=ImageDraw.Draw(s)
    f=ft('jakarta800.ttf',96);d.text((W/2-d.textlength(n,font=f)/2,255),n,font=f,fill=BURG)
    ff=ft('jakarta800.ttf',50);L=wrap(d,tx,ff,640)
    sw,sh_=800,len(L)*66+90
    slip=Image.new('RGBA',(sw+80,sh_+80),(0,0,0,0));sd=ImageDraw.Draw(slip)
    sd.rectangle((40+6,40+10,40+sw+6,40+sh_+10),fill=(60,25,20,70))
    slip=slip.filter(ImageFilter.GaussianBlur(10));sd=ImageDraw.Draw(slip)
    sd.rectangle((40,40,40+sw,40+sh_),fill=(252,248,241,255))
    y=40+45
    for ln in L:
        sd.text((40+sw/2-sd.textlength(ln,font=ff)/2,y),ln,font=ff,fill=BURG);y+=66
    slip=slip.rotate(-2.5,resample=Image.BICUBIC,expand=True)
    s.alpha_composite(slip,(W//2-slip.width//2,400))
    ph=700;top=400+slip.height-20+40
    im=prod(pth,ph,900)
    # fit above logo
    maxb=1565
    if top+ph>maxb: ph=maxb-top;im=prod(pth,ph,900)
    put(s,im,W//2,top)
    addlogo(s,230,1590)
    s.convert('RGB').save(f'carousel-{i+2}.png')
    print(i+2,top,ph,len(L))
