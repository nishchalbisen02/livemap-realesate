import cv2,numpy as np
im=cv2.imread('../v21-updated/slide1.png');h,w=im.shape[:2]
f=im.astype(np.float32)
def nfill(img,mask,sigma=30):
    m=(1-mask).astype(np.float32)
    num=cv2.GaussianBlur(img*m[...,None],(0,0),sigma);den=cv2.GaussianBlur(m,(0,0),sigma)[...,None]+1e-4
    return num/den
# ---- cubes
table=[(52,765,44),(130,882,34),(315,947,44),(371,988,18),(298,1277,36),(348,1329,22),(262,979,10),(270,985,8)]
toast=[(497,440,40),(345,485,46),(448,517,48),(612,465,32),(256,534,30),(300,597,26),(358,574,17),(467,508,17),(502,495,11),(552,492,11),(358,572,12),(305,600,12),(520,505,12)]
mt=np.zeros((h,w),np.uint8);mo=np.zeros((h,w),np.uint8)
for x,y,r in table:cv2.circle(mt,(x*2,y*2),r*2,1,-1)
for x,y,r in toast:cv2.circle(mo,(x*2,y*2),r*2,1,-1)
out=im.copy()
# table cubes: flat bg fill + grain
mtd=cv2.dilate(mt,np.ones((9,9),np.uint8))
fill=nfill(f,np.clip(mtd+ (f.mean(2)<150),0,1).astype(np.uint8),40)
a=cv2.GaussianBlur(mtd.astype(np.float32),(0,0),4)[...,None]
fl=np.clip(fill+np.random.normal(0,1.6,fill.shape),0,255)
out=(out*(1-a)+fl*a).astype(np.uint8)
# toast cubes: patch copy + seamless clone
rng=np.random.default_rng(3)
hsv=cv2.cvtColor(out,cv2.COLOR_BGR2HSV)
poly=np.array([(300,920),(1400,790),(1450,1080),(900,1320),(320,1290)],np.int32)
pm=np.zeros((h,w),np.uint8);cv2.fillPoly(pm,[poly],1)
good=((hsv[...,2]>185)&(hsv[...,1]<135)&(pm>0)).astype(np.uint8)
good=cv2.morphologyEx(good,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
forb=cv2.dilate(mo,np.ones((15,15),np.uint8))
good[forb>0]=0
res=out.copy()
for x,y,r in toast:
    R=int(r*2*1.05);cx,cy=x*2,y*2
    ring=np.zeros((h,w),np.uint8);cv2.circle(ring,(cx,cy),R+10,1,-1);cv2.circle(ring,(cx,cy),R,0,-1)
    ys,xs=np.where(ring>0)
    best=None
    for _ in range(2500):
        ox,oy=rng.integers(300,1500),rng.integers(800,1250)
        dx,dy=ox-cx,oy-cy
        if abs(dx)+abs(dy)<R*2:continue
        px,py=xs+dx,ys+dy
        if px.min()<0 or py.min()<0 or px.max()>=w or py.max()>=h:continue
        # whole disc of source must be spread
        sy0,sy1,sx0,sx1=oy-R-8,oy+R+8,ox-R-8,ox+R+8
        if sy0<0 or sx1>=w or good[sy0:sy1,sx0:sx1].mean()<0.82:continue
        d=np.abs(out[py,px].astype(np.float32)-out[ys,xs].astype(np.float32)).mean()
        if best is None or d<best[0]:best=(d,ox,oy)
    if best is None:print('none',x,y);continue
    d,ox,oy=best
    src=out[oy-R-4:oy+R+5,ox-R-4:ox+R+5].copy()
    msk=np.zeros(src.shape[:2],np.uint8);cv2.circle(msk,(R+4,R+4),R,255,-1)
    res=cv2.seamlessClone(src,res,msk,(cx,cy),cv2.NORMAL_CLONE)
out=res
cv2.imwrite('/tmp/nb/s1_nocubes.png',out)
# ---- remove loose cap + old jar leftovers (fill with cream bg only)
hsv2=cv2.cvtColor(out,cv2.COLOR_BGR2HSV)
valid=((hsv2[...,1]<62)&(hsv2[...,2]>205)).astype(np.uint8)
box=np.zeros((h,w),np.uint8);box[1425:1930,1830:2160]=1
oldj=np.zeros((h,w),np.uint8)
cv2.fillPoly(oldj,[np.array([(1085,1105),(1830,1105),(1860,1250),(1860,2350),(1020,2350),(1020,1560)],np.int32)],1)
red=((hsv2[...,1]>100)&((hsv2[...,0]<12)|(hsv2[...,0]>165))).astype(np.uint8)
red=cv2.dilate(red,np.ones((9,9),np.uint8))
fm=np.clip(box+oldj,0,1).astype(np.uint8)
prot=np.zeros((h,w),np.uint8);prot[1040:1345,1680:1960]=1
fm[(red>0)&(prot>0)]=0
valid[fm>0]=0
valid[cv2.dilate(fm,np.ones((25,25),np.uint8))>0]*=1
valid[(cv2.dilate(oldj,np.ones((3,3),np.uint8))>0)]=0
v=valid.astype(np.float32);of=out.astype(np.float32)
of4=cv2.resize(of*v[...,None],(w//4,h//4),interpolation=cv2.INTER_AREA);v4=cv2.resize(v,(w//4,h//4),interpolation=cv2.INTER_AREA)
def ms(sig):
    num=cv2.GaussianBlur(of4,(0,0),sig/4);den=cv2.GaussianBlur(v4,(0,0),sig/4)
    r=num/(den[...,None]+1e-6)
    return cv2.resize(r,(w,h),interpolation=cv2.INTER_LINEAR),cv2.resize(den,(w,h),interpolation=cv2.INTER_LINEAR)[...,None]
f1,d1=ms(60);f2,d2=ms(200);f3,d3=ms(500)
fl=np.where(d1>0.04,f1,np.where(d2>0.02,f2,f3))
fl=np.clip(fl+np.random.normal(0,1.6,fl.shape),0,255)
a=cv2.GaussianBlur(fm.astype(np.float32),(0,0),6)[...,None]
out=(out*(1-a)+fl*a).astype(np.uint8)
cv2.imwrite('/tmp/nb/s1_nocap.png',out)
# ---- real jar
jar=cv2.imread('real-jar-cutout.png',cv2.IMREAD_UNCHANGED)
JH=1190;JW=int(jar.shape[1]*JH/jar.shape[0])
jr=cv2.resize(jar,(JW,JH),interpolation=cv2.INTER_AREA)
cx,top=1440,1145
x0=cx-JW//2
sh=np.zeros((h,w),np.float32)
cv2.ellipse(sh,(cx+10,top+JH-8),(int(JW*0.52),46),0,0,360,1,-1)
sh1=cv2.GaussianBlur(sh,(0,0),38)*0.42
sh2=np.zeros((h,w),np.float32);cv2.ellipse(sh2,(cx,top+JH-4),(int(JW*0.47),18),0,0,360,1,-1)
sh2=cv2.GaussianBlur(sh2,(0,0),12)*0.5
shade=1-np.clip(sh1+sh2,0,0.6)
out=(out.astype(np.float32)*shade[...,None]).astype(np.uint8)
al=(jr[...,3:4].astype(np.float32)/255)
reg=out[top:top+JH,x0:x0+JW].astype(np.float32)
out[top:top+JH,x0:x0+JW]=(jr[...,:3]*al+reg*(1-al)).astype(np.uint8)
cv2.imwrite('/tmp/nb/s1_jar.png',out)
cv2.imwrite('slide1-new.png',out)
