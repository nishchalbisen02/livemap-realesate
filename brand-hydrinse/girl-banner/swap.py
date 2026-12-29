from PIL import Image,ImageFilter
import numpy as np,cv2,math
base=np.array(Image.open('stage_clean.png').convert('RGB'))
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
out=base.copy()
for name,cut,P in [('oil',cutout_oil(),OIL),('soft',cutout_soft(),SOFT)]:
    L=place(None,cut,**P)
    al=L[...,3].astype(np.float32)/255
    # fingers from original
    sk=skin(base);sk=cv2.morphologyEx(sk,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));sk=cv2.GaussianBlur(sk.astype(np.float32),(0,0),1.2)
    roi=np.zeros((H,W),np.float32)
    for x0,y0,x1,y1 in ROI[name]:roi[y0:y1,x0:x1]=1
    a2=al*(1-sk*roi)
    out=(out*(1-a2[...,None])+L[...,:3]*a2[...,None]).astype(np.uint8)
    np.save(f'/tmp/nb/al_{name}.npy',al)
Image.fromarray(out).save('swap1.png')
Image.fromarray(out).crop((1700,380,2060,1080)).save('/tmp/nb/s_oil.png')
Image.fromarray(out).crop((2300,160,2900,840)).save('/tmp/nb/s_soft.png')
