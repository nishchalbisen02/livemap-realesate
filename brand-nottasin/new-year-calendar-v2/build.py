import sys;sys.path.insert(0,'/home/user/livemap-realesate/brand-nottasin/new-year-calendar-v2')
from stickers import *
import os
W,H=2160,2700
BG=(246,238,224);LN=(214,200,176)
def torn(rnd,x0,x1,y0,y1,amp=5):
    pts=[];y=0;lf=rnd.uniform(0,6)
    n=(x1-x0)//5+1
    for i in range(n):
        x=x0+i*5;t=i/(n-1)
        base=y0+(y1-y0)*t
        y+=rnd.uniform(-amp,amp);y*=0.93
        pts.append((x,base+y+9*math.sin(i*0.05+lf)+5*math.sin(i*0.17)))
    return pts
def page(num,jan_year=2027):
    img=Image.new('RGBA',(W,H),BG+(255,));d=ImageDraw.Draw(img)
    # header
    d.text((100,130),"NOTTASIN",font=ImageFont.truetype(F+'jost500.ttf',62),fill=MAROON,anchor='lm')
    d.text((W-100,130),"NEW YEAR",font=ImageFont.truetype(F+'jost500.ttf',62),fill=MAROON,anchor='rm')
    d.text((W/2+20,200),"JAN-%d"%jan_year,font=ImageFont.truetype(F+'anton.ttf',250),fill=(225,211,188),anchor='mm')
    rows=[349,962,1664,2363];cols=[749,1504]
    for y in rows:d.line([(0,y),(W,y)],fill=LN,width=3)
    for x in cols:d.line([(x,rows[0]),(x,H)],fill=LN,width=3)
    fn=ImageFont.truetype(F+'jost.ttf',66);dc=(205,190,164)
    for (x,y),t in [((70,380),'01'),((780,380),'02'),((1535,380),'03'),((70,995),'08'),((70,1697),'15'),((70,2395),'22'),((780,2395),'23'),((1535,2395),'24')]:
        d.text((x,y),t,font=fn,fill=dc,anchor='lt')
    rnd=random.Random(11)
    x0,x1=295,1867
    top=torn(rnd,x0,x1,600,732);bot=torn(rnd,x0,x1,2175,2150,6)
    def band(edge,sgn):
        return [(x,y+sgn*(10+7*rnd.random())) for x,y in edge]
    wb_top=band(top,-1);wb_bot=band(bot,1)
    paper=top+bot[::-1]
    # shadow
    sh=Image.new('RGBA',(W,H),(0,0,0,0));ImageDraw.Draw(sh).polygon([(x+8,y+16) for x,y in wb_top+wb_bot[::-1]],fill=(0,0,0,110));sh=sh.filter(ImageFilter.GaussianBlur(16))
    img.alpha_composite(sh);d=ImageDraw.Draw(img)
    d.polygon(wb_top+wb_bot[::-1],fill=(253,251,247))
    d.polygon(paper,fill=MAROON)
    return img
def tape(img):
    tw,th=800,230;t=T(tw,th)
    t.rr((0,0,tw,th),0,GOLD)
    for x in range(0,tw+1,40):t.line([(x,0),(x,th)],3,(150,80,50))
    for y in range(0,th+1,38):t.line([(0,y),(tw,y)],3,(150,80,50))
    t.rr((0,0,tw,th),0,None,(190,140,70),3)
    sp=rot(t.done(),-3.5)
    sticker(img,sp,1085,640,1.0,0,border=0,shadow=True)
def txt(img,cover,lines,italic_top=None,y_mid=1500,size=None):
    d=ImageDraw.Draw(img);cx=1081
    if cover:
        d.text((cx,1050),"Our",font=ImageFont.truetype(F+'fraunces400i.ttf',290),fill=CREAM,anchor='mm')
        f=ImageFont.truetype(F+'jakarta800.ttf',300)
        for t,y in (("New Year",1290),("Resolution",1500)):
            sz=300
            while d.textlength(t,font=ImageFont.truetype(F+'jakarta800.ttf',sz))>1330:sz-=6
            d.text((cx,y),t,font=ImageFont.truetype(F+'jakarta800.ttf',sz),fill=CREAM,anchor='mm')
        d.text((cx,1760),"is..",font=ImageFont.truetype(F+'fraunces400i.ttf',290),fill=CREAM,anchor='mm')
    else:
        d.text((cx,1040),italic_top,font=ImageFont.truetype(F+'fraunces400i.ttf',170),fill=GOLD,anchor='mm')
        words=lines.split();sz=230
        while True:
            fb=ImageFont.truetype(F+'jakarta800.ttf',sz);L=[];cur=''
            for w in words:
                t=(cur+' '+w).strip()
                if d.textlength(t,font=fb)<=1380:cur=t
                else:L.append(cur);cur=w
            L.append(cur)
            if len(L)*sz*1.16<=640 or sz<120:break
            sz-=6
        lh=int(sz*1.16);y=1180+(640-len(L)*lh)//2+lh//2
        for l in L:d.text((cx,y),l,font=fb,fill=CREAM,anchor='mm');y+=lh
def stars_cluster(img):
    sticker(img,star(DMAROON),370,800,0.38,-8,border=8)
    sticker(img,star(GOLD),450,850,0.46,10,border=9)
    sticker(img,star(SILVER),380,935,0.33,-14,border=8)
def logo(img):
    lg=Image.open('/home/user/livemap-realesate/brand-nottasin/perfect-bite/NOTTASIN-logo-flat-gold-transparent.png').convert('RGBA');lg=lg.crop(lg.getbbox())
    a=lg.split()[3];m=Image.new('RGBA',lg.size,MAROON+(255,));m.putalpha(a)
    lw=300;m=m.resize((lw,int(m.height*lw/m.width)),Image.LANCZOS);img.alpha_composite(m,(100,H-60-m.height))
OUT='/home/user/livemap-realesate/brand-nottasin/new-year-calendar-v2/slides';os.makedirs(OUT,exist_ok=True)
R=["I’m finally moving on and blocking my ex.","I’m starting my fitness journey from 1st January.","I’ll attend college regularly and study harder.","No more junk food. Only healthy eating!","I’ll complete 10K steps every single day.","Less scrolling, more living. I’m cutting down on screen time!"]
def st(img,spr,x,y,sc,a=0,**k):
    g=1.3 if CUR[0]>1 else 1.0
    sticker(img,spr,x,y-(70 if CUR[0]>1 else 0),sc*g,a,**k)
CUR=[1]
def decorate(n,img):
    stars_cluster(img)
    if n==1:
        st(img,clip_tag(),1330,2160,1.0,0);st(img,disco(),1620,2190,1.0,0)
        st(img,sparkle(WHITE),1560,2020,0.8,0,border=0,shadow=False);st(img,sparkle(GOLD),1250,2330,0.6,0,border=0,shadow=False)
    if n==2:
        st(img,phone(360),1640,2230,0.78,8);st(img,broken_heart(260),1330,2300,0.8,-8);st(img,tag2027(520),560,2330,0.7,-6)
        st(img,sparkle(GOLD),1250,2040,0.8,0,border=0,shadow=False)
    if n==3:
        st(img,dumbbell(560),1560,2250,0.85,0);st(img,tag2027(520),560,2330,0.7,-6);st(img,sparkle(GOLD),1150,2090,0.9,0,border=0,shadow=False)
    if n==4:
        st(img,books(470),1610,2200,0.85,0);st(img,sparkle(GOLD),1250,2080,0.9,0,border=0,shadow=False);st(img,sparkle(WHITE),1840,2000,0.7,0,border=0,shadow=False)
    if n==5:
        st(img,bar(560),1500,2260,0.85,0);st(img,bowl(440),1000,2300,0.7,-6);st(img,apple(330),1810,2230,0.72,10)
    if n==6:
        for i,(x,y) in enumerate([(560,2150),(680,2070),(800,2150),(920,2070)]):sticker(img,foot(110,i%2==0),x,y,1.0,-18,border=7,shadow=False)
        st(img,stats_card(560),1650,2270,0.85,5);st(img,badge10k(260),1230,2300,0.8,0)
    if n==7:
        st(img,phone(330,'feed'),1650,2250,0.78,-8);st(img,bubble(300,'comment'),1300,2320,0.75,-8);st(img,bubble(300,'heart'),1900,2060,0.7,10)
    return img
os.makedirs(OUT,exist_ok=True)
for n in range(1,8):
    CUR[0]=n;img=page(n);tape(img)
    if n==1:txt(img,True,None)
    else:txt(img,False,R[n-2],"Resolution %02d"%(n-1))
    decorate(n,img);logo(img)
    o=img.convert('RGB');o.save(f'{OUT}/slide{n}-2160x2700.png');o.resize((1080,1350),Image.LANCZOS).save(f'{OUT}/slide{n}-1080x1350.png')
