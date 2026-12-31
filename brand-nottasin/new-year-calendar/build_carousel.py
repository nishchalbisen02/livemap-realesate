from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,random,math
F='/tmp/nb/fonts/'
W,H=2160,2700
BEIGE=(244,231,211);MAROON=(145,41,45)
def slide(num,kind,text):
    rnd=random.Random(7+num)
    img=Image.new('RGB',(W,H),(246,238,224));d=ImageDraw.Draw(img)
    # calendar sheet
    d.text((W//2,150),"JAN-2026",font=ImageFont.truetype(F+'anton.ttf',250),fill=(224,208,184),anchor='mt')
    LN=(205,190,166)
    d.line([(0,520),(W,520)],fill=LN,width=3)
    for x in (320,1060,1800):d.line([(x,520),(x,1040)],fill=LN,width=3)
    fn=ImageFont.truetype(F+'jost.ttf',60)
    for x,t in ((365,'%02d'%(num-1 if num>1 else 31)),(1105,'%02d'%num),(1845,'%02d'%(num+1))):d.text((x,560),t,font=fn,fill=(190,175,150) if x!=1105 else MAROON)
    # torn maroon paper with light torn edge
    def edge(y0,amp,step=14):
        pts=[];y=y0
        for x in range(-20,W+40,step):
            y+=rnd.uniform(-amp,amp);y=max(y0-40,min(y0+40,y));pts.append((x,y))
        return pts
    e=edge(900,12)
    paper_edge=[(x,y-14+rnd.uniform(-5,5)) for x,y in e]
    sh=Image.new('RGBA',(W,H),(0,0,0,0));sd=ImageDraw.Draw(sh)
    sd.polygon([(x,y+10) for x,y in e]+[(W,H),(0,H)],fill=(0,0,0,90));sh=sh.filter(ImageFilter.GaussianBlur(10))
    img=Image.alpha_composite(img.convert('RGBA'),sh).convert('RGB');d=ImageDraw.Draw(img)
    d.polygon(paper_edge+[(W,H),(0,H)],fill=(252,250,245))
    d.polygon(e+[(W,H),(0,H)],fill=MAROON)
    # tape (gold-beige with maroon grid)
    tape=Image.new('RGBA',(1300,330),(0,0,0,0));td=ImageDraw.Draw(tape)
    td.rectangle((0,0,1299,329),fill=(222,184,112,255))
    for x in range(0,1300,50):td.line([(x,0),(x,330)],fill=(120,60,40,255),width=3)
    for y in range(0,330,50):td.line([(0,y),(1300,y)],fill=(120,60,40,255),width=3)
    tape=tape.rotate(-3,expand=True,resample=Image.BICUBIC)
    tsh=Image.new('RGBA',tape.size,(0,0,0,0));tsh.paste((0,0,0,70),mask=tape.split()[3]);tsh=tsh.filter(ImageFilter.GaussianBlur(8))
    base=img.convert('RGBA');base.alpha_composite(tsh,(500+10,610+14));base.alpha_composite(tape,(500,610));img=base.convert('RGB');d=ImageDraw.Draw(img)
    # gold star on edge
    def star(cx,cy,R,col):
        pts=[]
        for i in range(10):
            r=R if i%2==0 else R*0.45;a=-math.pi/2+i*math.pi/5;pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        d.polygon(pts,fill=col)
    star(40,1330,95,(222,184,112))
    if kind=='cover':
        fi=ImageFont.truetype(F+'fraunces400i.ttf',330);fb=ImageFont.truetype(F+'jakarta800.ttf',250)
        d.text((W//2,1260),"Our",font=fi,fill=BEIGE,anchor='mm')
        d.text((W//2,1560),"New Year",font=fb,fill=BEIGE,anchor='mm')
        d.text((W//2,1830),"Resolutions",font=fb,fill=BEIGE,anchor='mm')
    else:
        fi=ImageFont.truetype(F+'fraunces400i.ttf',150)
        d.text((W//2,1130),"Resolution %02d"%(num-1),font=fi,fill=(222,184,112),anchor='mm')
        words=text.split();size=210
        while True:
            fb=ImageFont.truetype(F+'jakarta800.ttf',size);lines=[];cur=''
            for w in words:
                t=(cur+' '+w).strip()
                if d.textlength(t,font=fb)<=1750:cur=t
                else:lines.append(cur);cur=w
            lines.append(cur)
            if len(lines)*size*1.18<=900 or size<110:break
            size-=8
        lh=int(size*1.18);y=1240+(900-len(lines)*lh)//2+lh//2
        for l in lines:d.text((W//2,y),l,font=fb,fill=BEIGE,anchor='mm');y+=lh
    # logo
    lg=Image.open('perfect-bite/NOTTASIN-logo-flat-gold-transparent.png').convert('RGBA');lg=lg.crop(lg.getbbox())
    lw=420;lg=lg.resize((lw,int(lg.height*lw/lg.width)),Image.LANCZOS)
    img.paste(lg,((W-lw)//2,2300),lg)
    return img
R=["I’m finally moving on and blocking my ex.","I’m starting my fitness journey from 1st January.","I’ll attend college regularly and study harder.","No more junk food. Only healthy eating!","I’ll complete 10K steps every single day.","Less scrolling, more living. I’m cutting down on screen time!"]
import os
os.makedirs('new-year-calendar/carousel',exist_ok=True)
slides=[(1,'cover','')]+[(i+2,'res',t) for i,t in enumerate(R)]
for n,(num,k,t) in enumerate(slides,1):
    im=slide(num if k!='cover' else 1,k,t)
    im.save('new-year-calendar/carousel/slide%d-2160x2700.png'%n)
    im.resize((1080,1350),Image.LANCZOS).save('new-year-calendar/carousel/slide%d-1080x1350.png'%n)
