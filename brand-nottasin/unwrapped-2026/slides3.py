exec(open('build2.py').read())
import cv2
old=open('slides2.py').read().split('# ===== ')[1:]
OLD={p.split(' ')[0]:p.split('\n',1)[1] for p in old}
def HD(s,lines,theme='c',size=112,y=150,pitch=None,rot=-2):
    d=ImageDraw.Draw(s);f=AN(size);pitch=pitch or int(size*1.2)
    plain=RED if theme=='c' else CREAM
    bfill,btxt=(MAR,CREAM) if theme=='c' else (GOLD,DMAR)
    hb=f.getbbox('H')
    for t,k in lines:
        if k=='p': d.text((60,y),t,font=f,fill=plain)
        else:
            tw=d.textlength(t,font=f);padx=26;bw=tw+2*padx
            band(s,t,f,34+bw/2,y+(hb[1]+hb[3])/2,rot,bfill,btxt,padx=padx,pady=8)
            d=ImageDraw.Draw(s)
        y+=pitch
    return y
def runs(s,toks,x,y,mx,lh,theme='c',sz=30):
    d=ImageDraw.Draw(s);fn=JB(sz);fh=JX(sz);col=RED if theme=='c' else CREAM
    hf,hc=(MAR,CREAM) if theme=='c' else (GOLD,DMAR)
    cx=x;sp=d.textlength(' ',font=fn)
    for t,hl in toks:
        for w_ in t.split():
            f=fh if hl else fn;w=d.textlength(w_,font=f)
            if cx+w>x+mx: cx=x;y+=lh
            if hl: d.rounded_rectangle((cx-9,y-2,cx+w+9,y+lh-10),radius=8,fill=hf);d.text((cx,y),w_,font=f,fill=hc)
            else: d.text((cx,y),w_,font=f,fill=col)
            cx+=w+sp
    return y+lh
def badge(lines,d_px=300,rot=-10,fill=GOLD,ink=DMAR):
    S=d_px+60;im=Image.new('RGBA',(S,S),(0,0,0,0));dr=ImageDraw.Draw(im);c=S/2;R=d_px/2;N=30;pts=[]
    for i in range(N*2):
        a=math.pi*i/N;r=R if i%2==0 else R*0.92;pts.append((c+r*math.cos(a),c+r*math.sin(a)))
    dr.polygon(pts,fill=fill);dr.ellipse((c-R*.8,c-R*.8,c+R*.8,c+R*.8),outline=ink,width=4)
    fs=[AN(int(d_px*sz)) for _,sz in lines];hs=[f.getbbox(t)[3]-f.getbbox(t)[1] for (t,_),f in zip(lines,fs)];gap=d_px*0.03
    y=c-(sum(hs)+gap*(len(hs)-1))/2
    for (t,_),f,h_ in zip(lines,fs,hs):
        bb=f.getbbox(t);dr.text((c-dr.textlength(t,font=f)/2,y-bb[1]),t,font=f,fill=ink);y+=h_+gap
    return im.rotate(rot,resample=Image.BICUBIC,expand=True)
def crown(w=180):
    im=Image.new('RGBA',(200,160),(0,0,0,0));dr=ImageDraw.Draw(im)
    P=[(14,128),(14,40),(60,88),(100,18),(140,88),(186,40),(186,128)]
    dr.polygon(P,fill=GOLD,outline=MAR);dr.line(P+[P[0]],fill=MAR,width=6,joint='curve')
    dr.rectangle((14,128,186,148),fill=GOLD,outline=MAR,width=5)
    for x,y in [(14,40),(100,18),(186,40)]: dr.ellipse((x-12,y-12,x+12,y+12),fill=GOLD,outline=MAR,width=5)
    for x in (60,100,140): dr.ellipse((x-7,133,x+7,143),fill=MAR)
    return im.resize((w,int(160*w/200)),Image.LANCZOS)
def pc(img,x,y,rot=0): putc(img,rot and img.rotate(rot,expand=True,resample=Image.BICUBIC) or img,x,y)
def bgF():
    x,y=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H));g=(1-0.07*np.hypot(x-.5,y-.45)*1.4)[...,None]
    return Image.fromarray(np.clip(np.array(CREAM,np.float32)*g,0,255).astype(np.uint8)).convert('RGBA')
# ===== 1 cover =====
s=bgF();d=ImageDraw.Draw(s);addlogo(s,x=W-60-150,w=150)
head(d,[('2026',RED)],AN(300),52,70,0)
band(s,'UNWRAPPED.',AN(120),W/2-40,520,-3,MAR,CREAM,padx=44,pady=8)
block(d,"New products. Unexpected favourites. A few challenges. And a whole lot of chocolate.",JB(30),60,610,760,RED,42)
for n,cx in [('hazelnut-spread-clean.png',185),('strawberry-jar-clean.png',540),('almond-jar.png',895)]:
    putc(s,sticker(J[n],h=300,rot=(cx-540)/55),cx,905)
for n,cx,r in [('millet-muesli-clean.png',160,-4),('milbites.png',420,2),('milchocs-clean.png',675,5)]:
    putc(s,sticker(J[n],h=340,rot=r),cx,1145)
putc(s,sticker(J['almond-bar-box-clean2.png'],w=300,rot=-3),915,1170)
save(s,'01-cover')
# ===== 2 bars =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('WE RAISED','p'),('THE BAR.','b'),('LITERALLY.','p')],'c')
d=ImageDraw.Draw(s);y=block(d,"We wanted to create nutrition bars that tasted like an indulgence, not a compromise.",JB(30),60,580,640,RED,42)
runs(s,[("In ",0),("August",1),(", we made it happen with four delicious variants.",0)],60,y+8,640,44,'c')
putc(s,sticker(J['almond-bar-box-clean2.png'],w=520,rot=-3),290,1110)
for k,cap,cx,cy,r in [('almond','CHOCO ALMOND',700,925,-4),('almond-fudge','ALMOND FUDGE',915,925,4),('berry','CHOCO BERRY',700,1160,3),('peanut-fudge','PEANUT FUDGE',915,1160,-3)]:
    putc(s,sticker(bars[k],w=205,rot=r,ol=9),cx,cy)
    d=ImageDraw.Draw(s);f=AN(30);d.text((cx-d.textlength(cap,font=f)/2,cy+88),cap,font=f,fill=MAR)
save(s,'02-bars')
# ===== 3 trio =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('THREE TURNED','p'),('OUT TO BE','p'),('BETTER THAN ONE.','b')],'c')
d=ImageDraw.Draw(s);block(d,"Our Rebel Trio emerged as your top pick. Apparently, choosing just one flavour was overrated!",JB(30),60,580,700,RED,42)
putc(s,sticker(J['hazelnut-spread-clean.png'],h=360,rot=-8),200,1130)
putc(s,sticker(J['almond-jar.png'],h=360,rot=8),880,1140)
putc(s,sticker(J['strawberry-jar-clean.png'],h=420,rot=0),540,1100)
b=badge([('YOUR',0.13),('#1',0.36),('FAVOURITE',0.12)],d_px=290,rot=10,fill=MAR,ink=CREAM);putc(s,b,890,690)
save(s,'03-trio')
# ===== 4 twist =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('2026 HAD A','p'),('BERRY INTERESTING','p'),('PLOT TWIST.','b')],'c')
d=ImageDraw.Draw(s);block(d,"Who would have thought that Choco Strawberry would outsell Choco Hazelnut on our website? You surprised us!",JB(30),60,580,780,RED,42)
sj=sticker(J['strawberry-jar-clean.png'],h=400,rot=-4);putc(s,sj,290,1050)
cr=crown(165).rotate(28,expand=True,resample=Image.BICUBIC);putc(s,cr,206,834)
putc(s,sticker(J['hazelnut-spread-clean.png'],h=330,rot=7),880,1120)
band(s,'VS',AN(70),590,1060,-6,MAR,CREAM,padx=30,pady=6)
band(s,'THE UNEXPECTED WINNER.',AN(42),330,1312,-1,MAR,CREAM,padx=24,pady=6)
save(s,'04-twist')
# ===== 5 =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('NOT EVERYTHING','p'),('WORKED THE','b'),('FIRST TIME.','p')],'c',y=150)
d=ImageDraw.Draw(s);y=block(d,"Creating delicious food without added sugar is easier said than done.",JX(30),60,590,900,RED,40)
block(d,"Some recipes took us back to the drawing board. Others took us back to the kitchen. But compromising on taste was never an option.",JB(26),60,y+10,640,RED,36)
def ph(path,box,w,rot):
    im=Image.open(path).convert('RGBA').crop(box);im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS);return sticker(im,rot=rot,ol=14)
putc(s,ph('drive-bts-photos/bar-coating-1.jpg',(100,330,1000,1330),420,-5),270,1090)
putc(s,ph('drive-bts-photos/berry-bar-ready-to-be-coated.jpg',(0,500,899,1399),380,6),760,1130)
save(s,'05-bts')
# ===== 6 reach =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('WE MOVED INTO','p'),('MORE','p'),('NEIGHBOURHOODS.','b')],'c',size=100,pitch=122)
d=ImageDraw.Draw(s);block(d,"From online orders to your favourite quick-commerce platforms, finding Notta Sin became a little easier this year.",JB(30),60,560,760,RED,42)
d.text((60,700),'PLATFORMS ONBOARDED IN 2026',font=AN(40),fill=MAR)
for i,k in enumerate(['blinkit','zepto','instamart']):
    lg=Image.open(f'assets/logo-{k}.png').convert('RGBA').resize((250,250),Image.LANCZOS)
    m=Image.new('L',(250,250),0);ImageDraw.Draw(m).rounded_rectangle((0,0,249,249),radius=52,fill=255)
    lg.putalpha(m);s.alpha_composite(lg,(60+i*310,790))
    bd=badge([('NEW',0.30),('IN 2026',0.17)],d_px=112,rot=14,fill=MAR,ink=CREAM);putc(s,bd,60+i*310+232,812)
for n,h,r,cx,cy in [('millet-muesli-clean.png',255,-5,170,1215),('milchocs-clean.png',255,3,420,1215),('milbites.png',255,-3,670,1215),('almond-jar.png',235,5,920,1220)]:
    putc(s,sticker(J[n],h=h,rot=r),cx,cy)
save(s,'06-reach')
# ===== 7 team =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('MEET THE PEOPLE','p'),('BEHIND THE','p'),('INDULGENCE.','b')],'c',y=110)
d=ImageDraw.Draw(s);y=block(d,"The hands and hearts behind Notta Sin. The people who bring our products to life, make them, pack them and get them to you.",JX(30),60,550,900,RED,42)
block(d,"None of this would be possible without them.",JB(30),60,y+10,900,RED,42)
tp=Image.open('assets/team-factory-1.jpg').convert('RGBA').crop((0,0,1600,835));tp=tp.resize((960,int(tp.height*960/1600)),Image.LANCZOS)
putc(s,sticker(tp,rot=-1.5,ol=14),540,1030)
save(s,'07-team')
# ===== 7 chocolate =====
def choc():
    xs=np.arange(W,dtype=np.float32);edge=170+14*np.sin(xs/85)+9*np.sin(xs/37+1)
    for xc,w,L in [(70,40,330),(190,34,270),(300,48,470),(430,32,300),(560,54,540),(690,38,340),(800,46,430),(920,34,300),(1020,42,380)]:
        dx=xs-xc;m=np.abs(dx)<w;yv=(L-w)+np.sqrt(np.maximum(w*w-dx*dx,0));edge=np.where(m,np.maximum(edge,yv),edge)
    ys=np.arange(H,dtype=np.float32)[:,None];mask=(ys<edge[None,:]).astype(np.float32)
    mask=cv2.GaussianBlur(mask,(0,0),9);mask=(mask>0.5).astype(np.uint8)
    pad=np.vstack([np.ones((120,W),np.uint8),mask]);dist=cv2.distanceTransform(pad,cv2.DIST_L2,5)[120:]
    R=46;h=np.minimum(dist,R)/R;h=np.sqrt(1-(1-h)**2);h=cv2.GaussianBlur(h,(0,0),3)
    gy,gx=np.gradient(h);k=48;n=np.dstack([-gx*k,-gy*k,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-0.45,-0.65,0.62]);L/=np.linalg.norm(L);dif=np.clip(n@L,0,1);Hh=L+np.array([0,0,1.]);Hh/=np.linalg.norm(Hh);sp=np.clip(n@Hh,0,1)**50
    c0=np.array([38,17,11],np.float32);c1=np.array([160,96,56],np.float32)
    col=c0+(c1-c0)*(dif[...,None]**1.4);col*=(0.6+0.4*h[...,None]);col+=sp[...,None]*np.array([255,238,215])*0.95
    a=cv2.GaussianBlur(mask.astype(np.float32),(0,0),1.1)
    return Image.fromarray(np.dstack([np.clip(col,0,255),a*255]).astype(np.uint8),'RGBA')
def cube(c,r):
    cx,cy=c;P=lambda dx,dy:(cx+dx*r,cy+dy*r);dr=ImageDraw.Draw(s)
    for pts,col in [([P(0,-1),P(.866,-.5),P(0,0),P(-.866,-.5)],(252,250,246)),([P(-.866,-.5),P(0,0),P(0,1),P(-.866,.5)],(226,222,215)),([P(0,0),P(.866,-.5),P(.866,.5),P(0,1)],(198,193,186))]:
        dr.polygon(pts,fill=col,outline=(165,160,152))
s=bgF()
ch=choc();sh=Image.new('RGBA',s.size,(0,0,0,0));sh.paste((30,10,6,130),(0,14),ch.split()[3]);s.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)));s.alpha_composite(ch)
HD(s,[('OUR LONGEST','p'),('RELATIONSHIP?','p'),('CHOCOLATE.','b')],'c',y=560)
d=ImageDraw.Draw(s);d.text((60,1040),'OUR BIGGEST DISAGREEMENT?',font=AN(62),fill=RED)
d.text((60,1110),'ADDED SUGAR.',font=AN(118),fill=MAR);d.line((50,1185,640,1165),fill=MAR,width=12)
d.text((60,1285),"Some things just aren't meant to be together.",font=JB(30),fill=RED)
save(s,'08-chocolate')
# ===== 8 =====
s=bgF();d=ImageDraw.Draw(s)
HD(s,[('YOU MADE ROOM','p'),('FOR US IN YOUR DAY.','p')],'c',y=150,pitch=130)
d=ImageDraw.Draw(s);y=block(d,"Your breakfast bowls. Your office snack drawers. Your post-workout cravings.",JX(30),60,440,640,RED,42)
block(d,"Thousands of orders later, we're still excited about every single one.",JB(28),60,y+14,640,RED,38)
for k,(n,r,cx) in enumerate([('woman',-2,210),('man',1.5,540),('boy',-1.5,870)]):
    ph=Image.open(f'assets/web-people/{n}.jpg').convert('RGBA');ph=ph.resize((300,int(ph.height*300/ph.width)),Image.LANCZOS)
    putc(s,sticker(ph,rot=r,ol=12),cx,960)
save(s,'09-customers')
# ===== 9 promise =====
s=bgF();d=ImageDraw.Draw(s)
head(d,[("A LOT CHANGED IN 2026.",RED),("ONE THING DIDN'T.",MAR)],AN(72),60,150,84)
band(s,'NO ADDED SUGAR.',AN(138),W/2-10,470,-2,MAR,CREAM,padx=30,pady=6)
d=ImageDraw.Draw(s);head(d,[('NO PALM OIL.',RED)],AN(138),0,590,0,center=W/2+20)
band(s,'NO COMPROMISE',AN(138),W/2+10,860,2,GOLD,DMAR,padx=30,pady=6)
d=ImageDraw.Draw(s);head(d,[('ON TASTE.',RED)],AN(138),0,960,0,center=W/2-10)
d.text((60,1215),"And we're taking that promise into 2027.",font=JB(32),fill=RED)
save(s,'10-promise')
# ===== 10 thank you =====
s=Image.new('RGBA',(W,H),CREAM+(255,));x,y=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H))
g=(1-0.07*np.hypot(x-.5,y-.45)*1.4)[...,None];s=Image.fromarray(np.clip(np.array(CREAM,np.float32)*g,0,255).astype(np.uint8)).convert('RGBA')
d=ImageDraw.Draw(s);addlogo(s,x=W-60-150,w=150)
HD(s,[('THANK YOU FOR','p'),('BELIEVING IN','p'),('OUR REBELLION.','b')],'c',y=250)
d=ImageDraw.Draw(s);y=block(d,"For every order, every review, every recommendation and every bite. We're just getting started.",JB(32),60,700,860,RED,46)
d.line((60,y+40,260,y+40),fill=GOLD,width=5)
d.text((60,y+70),'With love,',font=ft('caveat700.ttf',92),fill=MAR)
d.text((60,y+170),'Ashish, Shipra &',font=ft('caveat700.ttf',92),fill=MAR);d.text((60,y+270),'Team Notta Sin',font=ft('caveat700.ttf',92),fill=MAR)
save(s,'11-thankyou')
