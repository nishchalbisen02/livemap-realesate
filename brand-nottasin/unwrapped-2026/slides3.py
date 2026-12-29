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
# ===== 1 cover =====
s=bgC('silk',seed=0.4,corners=((1,0),(0,1),(1,1)),rad=0.7);d=ImageDraw.Draw(s);addlogo(s,x=W-60-150,w=150)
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
s=bgM('silk',seed=0.5,corners=((1,0),(0,1)),rad=0.65);d=ImageDraw.Draw(s)
HD(s,[('WE RAISED','p'),('THE BAR.','b'),('LITERALLY.','p')],'m')
d=ImageDraw.Draw(s);y=block(d,"We wanted to create nutrition bars that tasted like an indulgence, not a compromise.",JB(30),60,580,640,CREAM,42)
runs(s,[("In ",0),("August",1),(", we made it happen with four delicious variants.",0)],60,y+8,640,44,'m')
putc(s,sticker(J['almond-bar-box-clean2.png'],w=520,rot=-3),290,1110)
for k,cap,cx,cy,r in [('almond','CHOCO ALMOND',700,925,-4),('almond-fudge','ALMOND FUDGE',915,925,4),('berry','CHOCO BERRY',700,1160,3),('peanut-fudge','PEANUT FUDGE',915,1160,-3)]:
    putc(s,sticker(bars[k],w=205,rot=r,ol=9),cx,cy)
    d=ImageDraw.Draw(s);f=AN(30);d.text((cx-d.textlength(cap,font=f)/2,cy+88),cap,font=f,fill=GOLD)
save(s,'02-bars')
# ===== 3 trio =====
s=bgM('ripple',rad=0.46,freq=3.0);d=ImageDraw.Draw(s)
HD(s,[('THREE TURNED','p'),('OUT TO BE','p'),('BETTER THAN ONE.','b')],'m')
d=ImageDraw.Draw(s);block(d,"Our Rebel Trio emerged as your top pick. Apparently, choosing just one flavour was overrated!",JB(30),60,580,700,CREAM,42)
putc(s,sticker(J['hazelnut-spread-clean.png'],h=360,rot=-8),200,1130)
putc(s,sticker(J['almond-jar.png'],h=360,rot=8),880,1140)
putc(s,sticker(J['strawberry-jar-clean.png'],h=420,rot=0),540,1100)
b=badge([('YOUR',0.13),('#1',0.36),('FAVOURITE',0.12)],d_px=290,rot=10);putc(s,b,890,690)
save(s,'03-trio')
# ===== 4 twist =====
s=bgC('ripple',rad=0.46,freq=3.0);d=ImageDraw.Draw(s)
HD(s,[('2026 HAD A','p'),('BERRY INTERESTING','p'),('PLOT TWIST.','b')],'c')
d=ImageDraw.Draw(s);block(d,"Who would have thought that Choco Strawberry would outsell Choco Hazelnut on our website? You surprised us!",JB(30),60,580,780,RED,42)
putc(s,sticker(J['strawberry-jar-clean.png'],h=450,rot=-5),290,1045)
putc(s,crown(190),285,790)
putc(s,sticker(J['hazelnut-spread-clean.png'],h=340,rot=7),880,1130)
band(s,'VS',AN(70),590,1050,-6,MAR,CREAM,padx=30,pady=6)
band(s,'THE UNEXPECTED WINNER.',AN(44),420,1300,-2,MAR,CREAM,padx=24,pady=6)
save(s,'04-twist')
# ===== 5 =====
exec(OLD['5'].replace("addlogo(s)","pass") if False else OLD['5'])
# ===== 6 reach =====
s=bgC('silk',seed=0.3,corners=((0,0),(1,1)),rad=0.65);d=ImageDraw.Draw(s)
HD(s,[('WE MOVED INTO','p'),('MORE','p'),('NEIGHBOURHOODS.','b')],'c',size=100,pitch=122)
d=ImageDraw.Draw(s);block(d,"From online orders to your favourite quick-commerce platforms, finding Notta Sin became a little easier this year.",JB(30),60,560,760,RED,42)
d.text((60,715),'NEW ON OUR SHELF IN 2026',font=AN(40),fill=MAR)
for i,nm in enumerate(['ZEPTO','BLINKIT','INSTAMART']):
    x0=60+i*322;d.rounded_rectangle((x0,775,x0+296,905),radius=28,fill=(255,255,255),outline=MAR,width=4)
    f=JX(40);d.text((x0+148-d.textlength(nm.title(),font=f)/2,818),nm.title(),font=f,fill=MAR)
for n,h,r,cx,cy in [('millet-muesli-clean.png',300,-5,170,1160),('milchocs-clean.png',300,3,420,1160),('milbites.png',300,-3,670,1160),('almond-jar.png',270,5,920,1170)]:
    putc(s,sticker(J[n],h=h,rot=r),cx,cy)
save(s,'06-reach')
# ===== 7 chocolate =====
def choc():
    xs=np.arange(W,dtype=np.float32);edge=560+22*np.sin(xs/85)+14*np.sin(xs/37+1)
    for xc,w,L in [(70,44,700),(190,36,640),(300,52,760),(430,34,660),(560,58,790),(690,40,700),(800,50,730),(920,36,650),(1020,46,760)]:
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
s=bgC('silk',seed=0.7,corners=((1,1),(0,1)),rad=0.5)
ch=choc();sh=Image.new('RGBA',s.size,(0,0,0,0));sh.paste((30,10,6,150),(0,16),ch.split()[3]);s.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)));s.alpha_composite(ch)
d=ImageDraw.Draw(s)
head(d,[('OUR LONGEST',CREAM),('RELATIONSHIP?',CREAM)],AN(112),60,110,124)
band(s,'CHOCOLATE.',AN(112),34+ (d.textlength('CHOCOLATE.',font=AN(112))+52)/2,445,-2,GOLD,DMAR,padx=26,pady=8)
d=ImageDraw.Draw(s);d.text((60,860),'OUR BIGGEST DISAGREEMENT?',font=AN(60),fill=RED)
d.text((60,935),'ADDED SUGAR.',font=AN(112),fill=MAR);d.line((50,1000,560,980),fill=MAR,width=12)
for c in [(840,1050),(930,1000),(950,1100),(860,1140),(770,1100)]: cube(c,58)
d=ImageDraw.Draw(s);cx,cy,rr=860,1075,140;d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),outline=MAR,width=16);d.line((cx-rr*.7,cy-rr*.7,cx+rr*.7,cy+rr*.7),fill=MAR,width=16)
d.text((60,1262),"Some things just aren't meant to be together.",font=JB(30),fill=RED)
save(s,'07-chocolate')
# ===== 8 =====
exec(OLD['8']);
# ===== 9 =====
exec(OLD['9'])
# ===== 10 thank you =====
s=Image.new('RGBA',(W,H),CREAM+(255,));x,y=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H))
g=(1-0.07*np.hypot(x-.5,y-.45)*1.4)[...,None];s=Image.fromarray(np.clip(np.array(CREAM,np.float32)*g,0,255).astype(np.uint8)).convert('RGBA')
d=ImageDraw.Draw(s);addlogo(s,x=W-60-150,w=150)
HD(s,[('THANK YOU FOR','p'),('BELIEVING IN','p'),('OUR REBELLION.','b')],'c',y=250)
d=ImageDraw.Draw(s);y=block(d,"For every order, every review, every recommendation and every bite. We're just getting started.",JB(32),60,700,860,RED,46)
d.line((60,y+40,260,y+40),fill=GOLD,width=5)
d.text((60,y+70),'With love,',font=ft('caveat700.ttf',92),fill=MAR)
d.text((60,y+170),'Ashish, Shipra &',font=ft('caveat700.ttf',92),fill=MAR);d.text((60,y+270),'Team Notta Sin',font=ft('caveat700.ttf',92),fill=MAR)
save(s,'10-thankyou')
