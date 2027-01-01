import cv2,numpy as np
k=2
g=cv2.imread('gemini-slide6.png');g=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4);h,w=g.shape[:2]
def S(v):return int(v*k)
# sparkle watermark removal (~720,1010)
yy0,xx0=np.mgrid[0:h,0:w]
R=S(33);star=((np.abs(xx0-S(720))/R)**0.6+(np.abs(yy0-S(1007))/R)**0.6<=1).astype(np.uint8)*255
star=cv2.dilate(star,np.ones((S(5),S(5)),np.uint8))
g=cv2.inpaint(g,star,9,cv2.INPAINT_TELEA)
orig=g.copy()
cx=S(523);bottom=S(974);Wj=S(392)
jar=cv2.imread('real-jar-cutout.png',cv2.IMREAD_UNCHANGED)
r0=160;s=Wj/jar.shape[1];body=jar[r0:]
bh=int(body.shape[0]*s)
br=cv2.resize(body,(Wj,bh),interpolation=cv2.INTER_AREA).astype(np.float32)
y0=bottom-bh;x0=cx-Wj//2
print('body top',y0/k,'height',bh/k)
# ---- 1. reshape upper part: stretch band above, compress rim
src_top=S(400);src_rim_end=S(560)
new_rim_top=S(452);new_rim_end=y0+S(4)
out=orig.copy()
xa,xb=S(325),S(725)
# column band remap: dest rows [S(330), new_rim_end] <- src rows [S(330),S(400)] stretched then [S(400),S(560)] compressed
ys=np.arange(S(330),new_rim_end)
srcy=np.where(ys<new_rim_top,S(330)+(ys-S(330))*(src_top-S(330))/(new_rim_top-S(330)),
              src_top+(ys-new_rim_top)*(src_rim_end-src_top)/(new_rim_end-new_rim_top)).astype(np.float32)
band=cv2.remap(orig,np.tile(np.arange(w,dtype=np.float32),(len(ys),1)),np.tile(srcy[:,None],(1,w)),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
hf=np.clip(np.minimum(np.arange(w)-xa,xb-np.arange(w))/S(22),0,1).astype(np.float32)
hf=np.where((np.arange(w)>=xa)&(np.arange(w)<=xb),hf,0)
out[S(330):new_rim_end]=(orig[S(330):new_rim_end]*(1-hf[None,:,None])+band*hf[None,:,None]).astype(np.uint8)
# ---- 2. real jar body with ellipse-clipped base, soft top feather
yy,xx=np.mgrid[0:h,0:w]
layer=np.zeros((h,w,3),np.float32);al=np.zeros((h,w),np.float32)
layer[y0:bottom,x0:x0+Wj]=br[...,:3];al[y0:bottom,x0:x0+Wj]=br[...,3]/255
ell=((xx-cx)/(Wj*0.5+S(2)))**2+((yy-(bottom-S(95)))/S(100))**2
al*=np.where(yy>bottom-S(95),np.clip((1-ell)*14,0,1),1.0).astype(np.float32)
# colour match neck
ai=out[y0-S(30):y0-S(8),cx-S(90):cx+S(90)].reshape(-1,3).mean(0)
rj=br[S(6):S(26),Wj//2-S(90):Wj//2+S(90),:3].reshape(-1,3).mean(0)
gain=np.clip(ai/rj,0.9,1.12);print(gain);layer*=gain
ramp=np.clip((yy-y0)/S(40),0,1).astype(np.float32);al*=ramp
res=out.astype(np.float32)*(1-al[...,None])+layer*al[...,None]
# ---- 3. keep fingers/hands from original
hsv=cv2.cvtColor(orig,cv2.COLOR_BGR2HSV);H,Sa,V=[hsv[...,i].astype(int) for i in range(3)]
skin=((H>=3)&(H<=24)&(Sa>=45)&(Sa<=215)&(V>=80))|((V<105)&((H<12)|(H>165))&(Sa>60))
reg=np.zeros((h,w),np.uint8);reg[S(690):,:]=1
excl=np.zeros((h,w),np.uint8)
cv2.fillPoly(excl,[np.array([(S(345),S(690)),(S(705),S(690)),(S(705),S(900)),(S(440),S(915)),(S(345),S(905))],np.int32)],1)
keep=(skin&(reg>0)&(excl==0)).astype(np.uint8)
keep=cv2.morphologyEx(keep,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
cv2.imwrite('/tmp/nb/keep.png',cv2.resize(keep*255,(432,576)))
ka=cv2.GaussianBlur(keep.astype(np.float32),(0,0),1.5)[...,None]
ch=(al>0.02).astype(np.float32)[...,None]
res=res*(1-ka*ch)+orig.astype(np.float32)*ka*ch
res=np.clip(res,0,255).astype(np.uint8)
cv2.imwrite('gemini-fixed-slide6.png',res)
cv2.imwrite('/tmp/nb/f6.png',cv2.resize(res,(864,1152)))
