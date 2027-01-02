import cv2,numpy as np
k=2
g=cv2.imread('gemini-slide6.png');g=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4);h,w=g.shape[:2]
def S(v):return int(v*k)
yy,xx=np.mgrid[0:h,0:w]
R=S(33);star=((np.abs(xx-S(720))/R)**0.6+(np.abs(yy-S(1007))/R)**0.6<=1).astype(np.uint8)*255
star=cv2.dilate(star,np.ones((S(5),S(5)),np.uint8));g=cv2.inpaint(g,star,9,cv2.INPAINT_TELEA)
orig=g.copy()
# --- remove old jar top (rim + spread + lower drip) by inpainting background above new jar top
jar=cv2.imread('real-jar-cutout.png',cv2.IMREAD_UNCHANGED)
Wj=S(418);s=Wj/jar.shape[1];JH=int(jar.shape[0]*s);cx=S(523);bottom=S(974);top=bottom-JH;x0=cx-Wj//2
print('jar top',top/k,'h/w',JH/Wj)
jr=cv2.resize(jar,(Wj,JH),interpolation=cv2.INTER_AREA).astype(np.float32)
hsv=cv2.cvtColor(orig,cv2.COLOR_BGR2HSV);H,Sa,V=[hsv[...,i].astype(int) for i in range(3)]
# drip: creamy pixels in column strip, from y=345 down to jar top
dm=((V>175)&(Sa<110)&(xx>S(485))&(xx<S(575))&(yy>S(345))&(yy<top+S(20))).astype(np.uint8)
dm=cv2.morphologyEx(dm,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8));dm=cv2.dilate(dm,np.ones((S(7),S(7)),np.uint8))
# old rim strip sticking out above new jar top
rm=np.zeros((h,w),np.uint8);rm[S(394):top+S(4),S(312):S(740)]=1
# only pixels of old jar (light/clear) - inpaint whole strip
mask=np.clip(dm+rm,0,1).astype(np.uint8)*255
base=cv2.inpaint(orig,mask,11,cv2.INPAINT_TELEA)
# --- paste full real jar
layer=np.zeros((h,w,3),np.float32);al=np.zeros((h,w),np.float32)
layer[top:bottom,x0:x0+Wj]=jr[...,:3];al[top:bottom,x0:x0+Wj]=jr[...,3]/255
ell=((xx-cx)/(Wj*0.5+S(2)))**2+((yy-(bottom-S(95)))/S(100))**2
al*=np.where(yy>bottom-S(95),np.clip((1-ell)*14,0,1),1.0).astype(np.float32)
res=base.astype(np.float32)*(1-al[...,None])+layer*al[...,None]
# --- fingers from original
skin=((H>=3)&(H<=24)&(Sa>=45)&(Sa<=215)&(V>=80))|((V<105)&((H<12)|(H>165))&(Sa>60))
reg=np.zeros((h,w),np.uint8);reg[S(690):,:]=1
excl=np.zeros((h,w),np.uint8)
cv2.fillPoly(excl,[np.array([(S(345),S(690)),(S(705),S(690)),(S(705),S(900)),(S(440),S(915)),(S(345),S(905))],np.int32)],1)
keep=(skin&(reg>0)&(excl==0)).astype(np.uint8)
keep=cv2.morphologyEx(keep,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
ka=cv2.GaussianBlur(keep.astype(np.float32),(0,0),1.5)[...,None]
ch=(al>0.02).astype(np.float32)[...,None]
res=res*(1-ka*ch)+orig.astype(np.float32)*ka*ch
res=np.clip(res,0,255).astype(np.uint8)
cv2.imwrite('gemini-exactjar-slide6.png',res)
c=res[0:2160];b=cv2.resize(c,(2160,2700),interpolation=cv2.INTER_LANCZOS4)
cv2.imwrite('slide6-v23-exactjar-2160x2700.png',b);cv2.imwrite('slide6-v23-exactjar-1080x1350.png',cv2.resize(b,(1080,1350),interpolation=cv2.INTER_AREA))
