from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,cv2
from scipy import ndimage as ndi
F='/tmp/nb/fonts/'
W,H=2160,3840
BG=(221,237,237);TEAL=(0,66,75)
canvas=Image.new('RGB',(W,H),BG)
# --- bottle cutout
src=Image.open('sample-bottle-hand/gemini-label-blurred.png').convert('RGB');a=np.array(src).astype(int)
white=(a.min(2)>=247)
lab,n=ndi.label(white);edge=set(lab[0,:])|set(lab[-1,:])|set(lab[:,0])|set(lab[:,-1]);edge.discard(0)
bgm=np.isin(lab,list(edge))
for i in range(1,n+1):
    ys,xs=np.where(lab==i)
    if len(ys)>1500 and ys.mean()>1400:bgm|=(lab==i)
alpha=(~bgm).astype(np.uint8)*255
alpha=cv2.morphologyEx(alpha,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
alpha=cv2.GaussianBlur(alpha,(0,0),1.1)
sc=1.1
sw,sh=int(src.width*sc),int(src.height*sc)
fg=src.resize((sw,sh),Image.LANCZOS);am=Image.fromarray(alpha).resize((sw,sh),Image.LANCZOS)
# blend edge colour toward bg to avoid white halo
fa=np.array(fg).astype(float);m=np.array(am)[...,None]/255.
fa=fa*m+np.array(BG)*(1-m) if False else fa
fg=Image.fromarray(fa.astype(np.uint8))
bx=int(W/2-893*sc)
by=int(1500-175*sc)
canvas.paste(fg,(bx,by),am)
d=ImageDraw.Draw(canvas)
# --- headline
def ctext(txt,font,y,fill=TEAL,shear=0):
    w=d.textlength(txt,font=font)
    if shear:
        tmp=Image.new('RGBA',(int(w)+200,int(font.size*1.6)),(0,0,0,0));td=ImageDraw.Draw(tmp)
        td.text((100,10),txt,font=font,fill=fill)
        tmp=tmp.transform(tmp.size,Image.AFFINE,(1,shear,-shear*tmp.height*0.7,0,1,0),Image.BICUBIC)
        canvas.paste(tmp,(int((W-tmp.width)/2),y),tmp)
    else:d.text(((W-w)/2,y),txt,font=font,fill=fill)
ctext("First Impressions Are In",ImageFont.truetype(F+'fraunces600.ttf',160),520)
ctext("From our beta tester",ImageFont.truetype(F+'fraunces400i.ttf',112),740)
# --- bubbles
BF=ImageFont.truetype(F+'jost500.ttf',56)
EF=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
def emoji(ch):
    t=Image.new('RGBA',(140,140),(0,0,0,0));ImageDraw.Draw(t).text((0,0),ch,font=EF,embedded_color=True);t=t.crop(t.getbbox());return t.resize((int(t.width*56/t.height),56),Image.LANCZOS)
BUB=(255,255,255)
def bubble(lines,x,y,tail='l',pad=(54,38),em=None):
    lh=80
    E=emoji(em) if em else None
    w=max(d.textlength(l,font=BF)+(E.width+14 if (E and i==len(lines)-1) else 0) for i,l in enumerate(lines))+pad[0]*2;h=lh*len(lines)+pad[1]*2-14
    bl=Image.new('RGBA',(int(w)+120,int(h)+60),(0,0,0,0));bd=ImageDraw.Draw(bl)
    ox,oy=60,10
    bd.rounded_rectangle((ox,oy,ox+w,oy+h),radius=int(min(h/2,60)),fill=BUB)
    def bez(p0,p1,p2,n=14):
        return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
    if tail=='l':
        bx0,by0=ox,oy+h
        pts=[(bx0+8,by0-70)]+bez((bx0+8,by0-70),(bx0+6,by0-8),(bx0-44,by0+12))+bez((bx0-44,by0+12),(bx0+30,by0+14),(bx0+90,by0-14))[1:]
    else:
        bx0,by0=ox+w,oy+h
        pts=[(bx0-8,by0-70)]+bez((bx0-8,by0-70),(bx0-6,by0-8),(bx0+44,by0+12))+bez((bx0+44,by0+12),(bx0-30,by0+14),(bx0-90,by0-14))[1:]
    bd.polygon(pts,fill=BUB)
    for i,l in enumerate(lines):bd.text((ox+pad[0],oy+pad[1]-4+i*lh),l,font=BF,fill=(10,10,10))
    if E:
        lx=ox+pad[0]+d.textlength(lines[-1],font=BF)+14
        bl.paste(E,(int(lx),int(oy+pad[1]-4+(len(lines)-1)*lh+2)),E)
    sh=Image.new('RGBA',bl.size,(0,0,0,0));sh.putalpha(bl.getchannel('A').point(lambda v:int(v*0.10)));sh=sh.filter(ImageFilter.GaussianBlur(10))
    canvas.paste(sh,(x-ox,y-oy+8),sh)
    canvas.paste(bl,(x-ox,y-oy),bl)
bubble(["My scalp feels so much less","itchy now!"],150,1000,em='🥹')
bubble(["Feels like nighttime hair therapy!"],1050,1130,tail='r')
bubble(["Scalp flakes have reduced!"],100,1500)
bubble(["Less hair on comb while brushing"],1128,1565,tail='r',em='👍')
bubble(["Hair health is so much","better now"],150,1950,em='❤️')

import math
AF=ImageFont.truetype(F+'fraunces.ttf',68)
def arc_text(txt,cx,cy,R,th0,th1,track=6):
    widths=[d.textlength(c,font=AF)+track for c in txt];tot=sum(widths)
    pos=0
    for c,wc in zip(txt,widths):
        t=(pos+wc/2)/tot;th=math.radians(th0+(th1-th0)*t);pos+=wc
        px,py=cx+R*math.cos(th),cy+R*math.sin(th)
        tx,ty=-math.sin(th),math.cos(th);phi=math.degrees(math.atan2(-ty,tx))
        g=Image.new('RGBA',(160,160),(0,0,0,0));ImageDraw.Draw(g).text((80,80),c,font=AF,fill=TEAL,anchor='mm')
        g=g.rotate(phi,resample=Image.BICUBIC);canvas.paste(g,(int(px-80),int(py-80)),g)
AX,CY,RR=1085,3420,620
arc_text("YOUR TURN SOON!!",AX,CY,RR,153,227)
arc_text("YOUR TURN SOON!!",AX,CY,RR,-47,27)
# --- logo (extracted from earlier approved post)
lg=Image.open('hydrinse-before-after-hair/split-newlogo-2160x2700.png').convert('RGB').crop((150,100,560,215))
b=np.array(lg).astype(float);bgc=np.array(lg.getpixel((2,2)),float)
dist=np.abs(b-bgc).sum(2);al=np.clip((dist-25)/110,0,1)
logo=Image.new('RGBA',lg.size,TEAL+(0,));logo.putalpha(Image.fromarray((al*255).astype(np.uint8)))
bb=logo.getbbox();logo=logo.crop(bb);logo=logo.resize((int(logo.width*0.9),int(logo.height*0.9)),Image.LANCZOS)
canvas.paste(logo,(W-logo.width-110,300),logo)
canvas.save('insta-beta/hydrinse-beta-tester-story-2160x3840.png')
canvas.resize((1080,1920),Image.LANCZOS).save('insta-beta/hydrinse-beta-tester-story-1080x1920.png')
