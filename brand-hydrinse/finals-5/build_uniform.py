from PIL import Image,ImageDraw,ImageFont
import numpy as np,cv2
FW,FH=3840,1600
TEAL=(0,66,75);BTN=(62,125,122)
F=lambda n,s:ImageFont.truetype(f'/tmp/nb/fonts/{n}.ttf',s)
HS,SS,ES,ESP=132,72,54,8          # heading, sub, eyebrow sizes, eyebrow letter spacing
LX,RX=260,2420                    # text column x (left / right banners)
HSTEP=152           # eyebrow y, heading y, heading line step
SUBSTEP=106;BH=178;BGAP=70
def erase(img,rects):
    a=np.array(img.convert('RGB'));H,W=a.shape[:2]
    m=np.zeros((H,W),np.uint8)
    for x0,y0,x1,y1 in rects:m[y0:y1,x0:x1]=255
    k=6;sa=cv2.resize(a,(W//k,H//k),interpolation=cv2.INTER_AREA);sm=cv2.resize(m,(W//k,H//k),interpolation=cv2.INTER_NEAREST)
    sm=cv2.dilate(sm,np.ones((3,3),np.uint8))
    bg=cv2.inpaint(sa,sm,9,cv2.INPAINT_TELEA);bg=cv2.resize(bg,(W,H),interpolation=cv2.INTER_CUBIC)
    mf=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),6)[...,None]
    # keep fine grain from neighbourhood
    return Image.fromarray(np.clip(a*(1-mf)+bg*mf,0,255).astype(np.uint8))

TARGET=np.array([221,237,237],np.float32)
def flatten(img,damp=0.45,sig=180,mist=None,extra=None):
    a=np.array(img.convert('RGB')).astype(np.float32);H,W=a.shape[:2]
    R,G,B=a[...,0],a[...,1],a[...,2];lum=a.mean(2)
    bgm=((lum>165)&(G-R>=5)&(B-R>=3)&((a.max(2)-a.min(2))<=48))
    mu=cv2.blur(lum,(15,15));sd=np.sqrt(np.maximum(cv2.blur(lum*lum,(15,15))-mu*mu,0))
    halo=(lum>205)&(lum<241)&((a.max(2)-a.min(2))<=30)&(sd<4.5)
    if mist is not None:
        x0,y0,x1,y1,ex=mist;mm=np.zeros(lum.shape,bool);mm[y0:y1,x0:x1]=True
        for (a0,b0,a1,b1) in ex: mm[b0:b1,a0:a1]=False
        mist_px=mm&((a.max(2)-a.min(2))<=32)&(lum>196)
        bgm=bgm|halo|mist_px
    if extra is not None: bgm=bgm|extra
    bgm=(bgm|halo).astype(np.float32)
    bgm=cv2.erode(bgm,np.ones((9,9),np.uint8))
    k=4;sm=cv2.resize(a*bgm[...,None],(W//k,H//k),interpolation=cv2.INTER_AREA);sw=cv2.resize(bgm,(W//k,H//k),interpolation=cv2.INTER_AREA)
    s=sig/k;fld=cv2.GaussianBlur(sm,(0,0),s);wt=cv2.GaussianBlur(sw,(0,0),s)[...,None]
    fld=fld/np.maximum(wt,1e-3)
    # fill where no bg info: wide blur fallback
    far=cv2.GaussianBlur(sm,(0,0),s*4)/np.maximum(cv2.GaussianBlur(sw,(0,0),s*4)[...,None],1e-3)
    wc=np.clip(wt*4,0,1);fld=fld*wc+far*(1-wc)
    fld=cv2.resize(fld,(W,H),interpolation=cv2.INTER_CUBIC)
    out=TARGET+(a-fld)*damp
    al=cv2.GaussianBlur(bgm,(0,0),5)[...,None]
    res=a*(1-al)+out*al
    return Image.fromarray(np.clip(res,0,255).astype(np.uint8))



def flatten2(img,sig=200,mist_fn=None):
    a=np.array(img.convert('RGB')).astype(np.float32);H,W=a.shape[:2]
    R,G,B=a[...,0],a[...,1],a[...,2];lum=a.mean(2);sat=a.max(2)-a.min(2)
    strict=((lum>165)&(lum<236)&(G-R>=5)&(B-R>=3)&(sat<=48)).astype(np.float32)
    strict=cv2.erode(strict,np.ones((7,7),np.uint8))
    k=4;sm=cv2.resize(a*strict[...,None],(W//k,H//k),interpolation=cv2.INTER_AREA);sw=cv2.resize(strict,(W//k,H//k),interpolation=cv2.INTER_AREA)
    s_=sig/k;fld=cv2.GaussianBlur(sm,(0,0),s_);wt=cv2.GaussianBlur(sw,(0,0),s_)[...,None]
    far=cv2.GaussianBlur(sm,(0,0),s_*4)/np.maximum(cv2.GaussianBlur(sw,(0,0),s_*4)[...,None],1e-3)
    fld=fld/np.maximum(wt,1e-3);wc=np.clip(wt*4,0,1);fld=fld*wc+far*(1-wc)
    fld=cv2.resize(fld,(W,H),interpolation=cv2.INTER_CUBIC)
    delta=TARGET-fld
    wide=((lum>150)&(sat<=58)).astype(np.float32)
    wbg=cv2.GaussianBlur(cv2.erode(wide,np.ones((5,5),np.uint8)),(0,0),4)[...,None]
    wl=np.clip((238-lum)/8,0,1)[...,None]
    out=a+delta*wbg*wl
    if mist_fn is not None:
        m=mist_fn(a).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),2.5)[...,None]
        out=out*(1-m)+(TARGET+(out-fld)*0.0)*m
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8))
def mist4(a):
    H,W=a.shape[:2];lum=a.mean(2);sat=a.max(2)-a.min(2)
    obj=((sat>=45)&(lum<226)).astype(np.uint8)
    obj=cv2.morphologyEx(obj,cv2.MORPH_CLOSE,np.ones((31,31),np.uint8))
    ff=obj.copy();m=np.zeros((H+2,W+2),np.uint8);cv2.floodFill(ff,m,(0,0),2)
    sil=((ff!=2)|(obj>0)).astype(np.uint8);sil=cv2.dilate(sil,np.ones((9,9),np.uint8))
    white=((lum>=238)&(sat<=16)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(white)
    caps=np.zeros((H,W),np.uint8)
    for i in range(1,n):
        if st[i,4]>6000: caps[lab==i]=1
    caps=cv2.dilate(caps,np.ones((13,13),np.uint8))
    for (x0,y0,x1,y1) in [(2570,60,2950,530),(2980,80,3360,450)]: caps[y0:y1,x0:x1]=1
    reg=np.zeros((H,W),bool);reg[:,2100:]=True
    return reg&(sil==0)&(caps==0)&(sat<=34)&(lum>196)

def foam_mask(img):
    a=np.array(img.convert('RGB')).astype(np.float32);H,W=a.shape[:2];lum=a.mean(2);sat=a.max(2)-a.min(2)
    obj=((sat>=45)&(lum<226)).astype(np.uint8)
    obj=cv2.morphologyEx(obj,cv2.MORPH_CLOSE,np.ones((31,31),np.uint8))
    ff=obj.copy();m=np.zeros((H+2,W+2),np.uint8);cv2.floodFill(ff,m,(0,0),2)
    sil=((ff!=2)|(obj>0)).astype(np.uint8)
    sil=cv2.dilate(sil,np.ones((9,9),np.uint8))
    for (x0,y0,x1,y1) in [(2590,80,2900,500),(3010,110,3320,420)]: sil[y0:y1,x0:x1]=1   # caps
    reg=np.zeros((H,W),bool);reg[:,2100:]=True
    return reg&(sil==0)&(sat<=34)&(lum>196)

def draw(img,x,eyebrow,head,sub,btn):
    d=ImageDraw.Draw(img)
    G1,G2,G3=70,60,80
    hgt=ES+G1+len(head)*HSTEP+G2+len(sub)*SUBSTEP+G3+BH
    top=int((FH-hgt)/2)+6
    f=F('jost500',ES);xx=x;EYy=top
    for ch in eyebrow:
        d.text((xx,EYy),ch,font=f,fill=TEAL);xx+=d.textlength(ch,font=f)+ESP
    y=EYy+ES+G1
    for t in head:
        d.text((x,y),t,font=F('fraunces600',HS),fill=TEAL);y+=HSTEP
    y+=G2-12
    for t in sub:
        d.text((x,y),t,font=F('jost400',SS),fill=TEAL);y+=SUBSTEP
    by=int(y+G3-26)
    fb=F('jost500',66);tw=d.textlength(btn,font=fb);bw=int(tw+80+50+90)
    d.rounded_rectangle((x,by,x+bw,by+BH),radius=BH//2,fill=BTN)
    d.text((x+80,by+BH/2),btn,font=fb,fill='white',anchor='lm')
    ax=x+80+tw+42;ay=by+BH/2
    d.line((ax,ay,ax+48,ay),fill='white',width=8);d.line((ax+26,ay-21,ax+50,ay),fill='white',width=8);d.line((ax+26,ay+21,ax+50,ay),fill='white',width=8)
    return by,bw
spec=[
('1-softener','3-softener-banner-GEMINI-label-fixed-whitecap-3840x1600.png',[(230,260,2100,1110),(240,1150,1290,1400)],LX,
 "INSTANT HARD WATER SOFTENER",["Soft Water In Seconds.","No Filters. No Plumbing."],["Add, Stir, Bathe. It Works In Any Bathroom,","Rented Flat Or Hotel."],"Shop Water Softener"),
('2-oil','10-oil-banner-ingredient-circles-3840x1400.png',[(1880,200,3800,960),(1890,970,2600,1170)],2200,
 "NEW · RENEWAL PRE-WASH TREATMENT",["Hard Water Hits Your","Scalp. Renewal Helps It","Recover."],["Calms Dandruff And Itch, And Helps","Strengthen Hair Against Breakage"],"Try Renewal"),
('3-flatlay','11-ingredients-flatlay-banner-3840x1600.png',[(2430,250,3800,1060),(2440,1120,3150,1320)],RX,
 "WHAT\u2019S INSIDE",["Powered By Peptides","Rooted In Nature"],["A Peptide + Herbal Pre-Wash Scalp","Treatment For A Healthier Scalp","And Stronger Hair."],"Try Renewal"),
('4-hero-leaning','1b-hero-both-products-leaning-3840x1600.png',[(230,150,1900,1110),(240,1180,1180,1440)],LX,
 "INDIA\u2019S HARD WATER CARE BRAND",["Better Hair Starts","At The Source."],["Targeted Care For Hard Water And","Everyday City Living."],"Find Your Fix"),
('6-softener-water','website-banner/slide3-FINAL-desktop-1920x800.png',[(200,240,2050,1000),(180,990,1050,1330)],LX,
 "INSTANT HARD WATER SOFTENER",["Soft Water In Seconds.","No Filters. No Plumbing."],["Add, Stir, Bathe. It Works In Any Bathroom,","Rented Flat Or Hotel."],"Soften My Water"),
('5-hair','hair-teal-banner/base-noText-v2.png',[],LX,
 "INDIA\u2019S HARD WATER CARE BRAND",["Better Hair Starts","At The Source."],["Targeted Care For Hard Water And","Everyday City Living."],"Find Your Fix")]
for n,f,rects,x,eb,h,s,b in spec:
    im=Image.open(f).convert('RGB')
    if rects: im=erase(im,rects)
    if n=='5-hair':
        CUT=215;im=im.crop((0,CUT,FW,FH));sc=FH/im.height;im=im.resize((round(im.width*sc),FH),Image.LANCZOS);OFF=420;im=im.crop((OFF,0,OFF+FW,FH))
    if n=='2-oil':
        sc=FH/im.height;im=im.resize((round(im.width*sc),FH),Image.LANCZOS).crop((0,0,FW,FH))
    im=flatten2(im,sig=(110 if n=='6-softener-water' else 200),mist_fn=mist4 if n=='4-hero-leaning' else None)
    by,bw=draw(im,x,eb,h,s,b);print(n,im.size,'button',by,bw)
    im.save(f'finals-5/uniform-{n}.png')
