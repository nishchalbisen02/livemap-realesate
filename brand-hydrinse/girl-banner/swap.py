from PIL import Image,ImageFilter
import numpy as np,cv2,math
base=np.array(Image.open('base_nowm.png').convert('RGB'))
H,W=base.shape[:2]
def cutout_oil():
    return Image.open('../products-all/oil-renewal-client-provided/oil-bottle-cutout.png').convert('RGBA')
def cutout_soft():
    s=Image.open('../products-all/softener/cutout-softener.png').convert('RGBA');a=np.array(s).astype(int)
    al=a[...,3].copy()
    leaf=(a[...,1]>a[...,2]+6)&(a[...,3]>0);leaf[:,:640]=False
    al[leaf]=0
    m=(al>128).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(m);i=1+np.argmax(st[1:,4]);m=(l==i).astype(np.uint8)
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);m2=np.zeros_like(m);cv2.drawContours(m2,cs,-1,1,-1)
    m2=cv2.GaussianBlur(m2.astype(np.float32),(0,0),3);m2=(m2>0.5).astype(np.uint8);m2=cv2.erode(m2,np.ones((3,3),np.uint8))
    a=np.array(s);a[...,3]=cv2.GaussianBlur(m2.astype(np.float32),(0,0),0.8)*255;s=Image.fromarray(a.astype(np.uint8))
    global SOFT_OFF
    SOFT_OFF=s.getbbox();print('off',SOFT_OFF)
    return s.crop(s.getbbox())
def place(img,cut,cx,cy,length,ang):
    cut=cut.crop(cut.getbbox());sc=length/cut.height
    c=cut.resize((int(cut.width*sc),int(cut.height*sc)),Image.LANCZOS)
    c=c.rotate(ang,expand=True,resample=Image.BICUBIC)
    L=Image.new('RGBA',(W,H),(0,0,0,0));L.alpha_composite(c,(int(cx-c.width/2),int(cy-c.height/2)));return np.array(L)
def skin(a):
    r,g,b=[a[...,i].astype(int) for i in range(3)]
    return ((r>135)&(g>85)&(b>70)&(r-b>22)&(r-b<125)&(r>g+12)).astype(np.uint8)
import sys
OIL=dict(cx=1935,cy=716,length=640,ang=-9)
SOFT=dict(cx=2587,cy=455,length=615,ang=30)
ROI={'oil':[(1700,680,1870,1080),(1960,840,2080,1080)],'soft':[(2690,420,2900,830),(2480,600,2800,830)]}

th=math.radians(33);uxx=(math.cos(th),-math.sin(th));uyy=(math.sin(th),math.cos(th));ox0,oy0=2604,551
def PP(lx,ly):return (ox0+lx*uxx[0]+ly*uyy[0],oy0+lx*uxx[1]+ly*uyy[1])
poly=np.array([PP(-8,-40),PP(150,-40),PP(150,118),PP(-8,118)],np.int32)
pm=np.zeros((H,W),np.uint8);cv2.fillPoly(pm,[poly],255)
bb=base.astype(int);white=(bb[...,0]>110)&(bb[...,1]>165)&(bb[...,2]>165)&(bb[...,0]<250)&(pm>0)&(bb[...,0]<bb[...,2]+10)
mk=cv2.bitwise_and(cv2.dilate(white.astype(np.uint8)*255,np.ones((7,7),np.uint8)),pm)
base=cv2.inpaint(base,mk,5,cv2.INPAINT_TELEA)
# white cap
_c=cutout_soft();_c=_c.crop(_c.getbbox());arr=np.array(_c);wid=(arr[...,3]>128).sum(1);split=int(np.argmax(wid>0.8*wid.max()));f=split/arr.shape[0]
Lc=place(None,_c,**SOFT)
yy,xx=np.mgrid[0:H,0:W];ax_=math.radians(SOFT['ang']);dxx,dyy=-math.sin(ax_),-math.cos(ax_)
along=(xx-SOFT['cx'])*dxx+(yy-SOFT['cy'])*dyy
capzone=(along>SOFT['length']*(0.5-f-0.008)).astype(np.float32);capzone=cv2.GaussianBlur(capzone,(0,0),3)
cp=np.array([(2400,258),(2490,198),(2543,282),(2446,339)],np.int32)
cm=np.zeros((H,W),np.uint8);cv2.fillPoly(cm,[cp],255);cm=cv2.GaussianBlur(cm.astype(np.float32)/255,(0,0),1.5)
acap=cm
out=base.copy().astype(np.float32)
r,g,b=[base[...,i].astype(int) for i in range(3)]
sk=skin(base);sk=cv2.morphologyEx(sk,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));sk=cv2.GaussianBlur(sk.astype(np.float32),(0,0),1.2)
def roi(name):
    z=np.zeros((H,W),np.float32)
    for x0,y0,x1,y1 in ROI[name]:z[y0:y1,x0:x1]=1
    return z
def maskimg(cut,rect):
    cut=cut.crop(cut.getbbox());m=Image.new('RGBA',cut.size,(0,0,0,0))
    from PIL import ImageDraw
    d=ImageDraw.Draw(m);d.rectangle(rect,fill=(255,255,255,255));m.putpixel((0,0),(255,255,255,1));m.putpixel((cut.width-1,cut.height-1),(255,255,255,1));return m
def patch(cut,P,rect,name,sig=28):
    global out
    L=place(None,cut,**P);Lf=L[...,:3].astype(np.float32)
    M=np.array(place(None,maskimg(cut,rect),**P))[...,3].astype(np.float32)/255
    M=cv2.GaussianBlur(M,(0,0),3)*(L[...,3]/255.0)*(1-sk*roi(name))
    # colour match low-freq
    G=lambda x:cv2.GaussianBlur(x,(0,0),sig)
    w=(M>0.5).astype(np.float32)
    ba=np.stack([G(out[...,c]*w) for c in range(3)],-1)/np.maximum(G(w),1e-3)[...,None]
    bl=np.stack([G(Lf[...,c]*w) for c in range(3)],-1)/np.maximum(G(w),1e-3)[...,None]
    Lm=np.clip(Lf*(ba/np.maximum(bl,1)),0,255)
    out=out*(1-M[...,None])+Lm*M[...,None]
lumc=cv2.cvtColor(base,cv2.COLOR_RGB2GRAY).astype(np.float32);sel=cm>0.5
lo,hi=np.percentile(lumc[sel],5),np.percentile(lumc[sel],95);nrm=np.clip((lumc-lo)/(hi-lo+1e-3),0,1)
tgt=np.stack([240+10*nrm,243+8*nrm,244+8*nrm],-1)*0+np.stack([226+26*nrm,230+23*nrm,232+22*nrm],-1)
out=out*(1-acap[...,None])+tgt*acap[...,None]
_c=cutout_soft();_bb=SOFT_OFF

Ls=place(None,_c,**SOFT);Ms=np.array(place(None,maskimg(_c,(470-_bb[0],585-_bb[1],775-_bb[0],1005-_bb[1])),**SOFT))[...,3].astype(np.float32)/255
lum=Ls[...,:3].astype(np.float32).mean(2);bgm=cv2.medianBlur(lum.astype(np.uint8),31).astype(np.float32)
ta=np.clip((lum-bgm-12)/40,0,1)*Ms*(Ls[...,3]/255.0)*(1-sk*roi('soft'))
ta=cv2.GaussianBlur(ta,(0,0),0.6)
out=out*(1-ta[...,None])+np.array([240,244,240],np.float32)*ta[...,None]

patch(cutout_oil(),OIL,(128,780,392,1340),'oil')
out=out.astype(np.uint8)
Image.fromarray(out).save('swap1.png')
Image.fromarray(out).crop((1700,380,2060,1080)).save('/tmp/nb/s_oil.png')
Image.fromarray(out).crop((2300,160,2900,840)).save('/tmp/nb/s_soft.png')
