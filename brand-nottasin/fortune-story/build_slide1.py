import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
F='/tmp/nb/fonts/'
g=cv2.imread('gemini-out/gemini-four-cracked-cookies.png').astype(np.float32);h,w=g.shape[:2]
model=np.load('/tmp/nb/model.npy');Dr=g-model;Dr=np.sign(Dr)*np.maximum(np.abs(Dr)-4,0);D=cv2.copyMakeBorder(Dr,450,450,450,450,cv2.BORDER_CONSTANT,value=(0,0,0))
W,H=1080,1920
bg=cv2.resize(model,(W,H),interpolation=cv2.INTER_CUBIC)
bg=np.clip(bg,0,255)
canvas=bg.copy()
s=0.56
cells={'01':((425,1043),(290,680),(363,1041)),'02':((1130,1046),(790,680),(1025,1046)),'03':((425,1692),(290,1175),(350,1690)),'04':((1130,1695),(790,1175),(1012,1695))}
RX,RY=345,380
def flat(n,f=.07):
    x=np.ones(n,np.float32);m=int(n*f);r=0.5-0.5*np.cos(np.linspace(0,np.pi,m));x[:m]=r;x[-m:]=r[::-1];return x
win=np.outer(flat(2*RY),flat(2*RX)).astype(np.float32)
strips={}
for k,((cx,cy),(tx,ty),sc_) in cells.items():
    crop=D[cy+450-RY:cy+450+RY,cx+450-RX:cx+450+RX]*win[...,None]
    sc=cv2.resize(crop,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    hh,ww=sc.shape[:2];x0=int(tx-ww/2);y0=int(ty-hh/2)
    canvas[y0:y0+hh,x0:x0+ww]+=sc
    strips[k]=(tx,ty)
out=Image.fromarray(np.clip(canvas,0,255).astype(np.uint8)[...,::-1])
MAROON=(142,36,38)
def font(n,sz): return ImageFont.truetype(F+n,sz)
d=ImageDraw.Draw(out)
def spaced(txt,f,cx,y,sp):
    wd=sum(d.textlength(c,font=f)+sp for c in txt)-sp;x=cx-wd/2
    for c in txt: d.text((x,y),c,font=f,fill=MAROON);x+=d.textlength(c,font=f)+sp
spaced('PICK YOUR FORTUNE FOR',font('jakarta700.ttf',34),W/2,265,5)
f2=font('jakarta800.ttf',150);t='2027';d.text((W/2-d.textlength(t,font=f2)/2,305),t,font=f2,fill=MAROON)
texts={'01':"Life's about to get sweeter. And no, you don't have to feel guilty about it.",
'02':"Your glow-up will be powered by protein. Obviously.",
'03':"2027: Less overthinking, more protein-ing.",
'04':"Expect more sweet moments and fewer bitter endings."}
def wrap(t,f,mx):
    ws=t.split();lines=[];cur=''
    for w_ in ws:
        tt=(cur+' '+w_).strip()
        if d.textlength(tt,font=f)<=mx: cur=tt
        else: lines.append(cur);cur=w_
    lines.append(cur);return lines
ft=font('jakarta600.ttf',29) if False else font('jakarta700.ttf',29)
for k,(tx,ty) in [(k,v[1]) and (k,v[1]) for k,v in cells.items()]:
    pass
for k,v in cells.items():
    tx,ty=v[1]
    lines=wrap(texts[k],ft,440)
    y=ty+185
    for ln in lines:
        d.text((tx-d.textlength(ln,font=ft)/2,y),ln,font=ft,fill=MAROON);y+=39
# numbers on strips (rotated)
fn=font('jakarta800.ttf',46)
for k,v in cells.items():
    (cx,cy),(tx0,ty0),(sx,sy)=v
    tx=tx0+(sx-cx)*s;ty=ty0+(sy-cy)*s
    # strip centre offset from cell centre: strips are centred on cell centre in source
    lay=Image.new('RGBA',(200,100),(0,0,0,0));dd=ImageDraw.Draw(lay)
    dd.text((100-dd.textlength(k,font=fn)/2,50-28),k,font=fn,fill=MAROON+(255,))
    lay=lay.rotate(18.3,resample=Image.BICUBIC,expand=True)
    out.paste(lay,(int(tx-lay.width/2)+24,int(ty-lay.height/2)-4),lay)
# logo badge
lg=Image.open('../client-originals-2026-12-28/logo/nottasin-logo-gold-badge_IMG_3709.png').convert('RGBA');lg=lg.crop(lg.getbbox())
lw=230;lg=lg.resize((lw,int(lg.height*lw/lg.width)),Image.LANCZOS)
out.paste(lg,(W//2-lw//2,1530),lg)
out.save('slide1-four-fortunes.png');print(out.size)
