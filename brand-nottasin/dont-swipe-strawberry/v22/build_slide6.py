import cv2,numpy as np
im=cv2.imread('../v21-updated/slide6.png');h,w=im.shape[:2]
jar=cv2.imread('real-jar-cutout.png',cv2.IMREAD_UNCHANGED)
W=940;s=W/jar.shape[1];JH=int(jar.shape[0]*s)
jr=cv2.resize(jar,(W,JH),interpolation=cv2.INTER_AREA).astype(np.float32)
cx=1312;bottom=2290;y0=bottom-JH;x0=cx-W//2
seam=1335
# colour match real cream to AI neck at seam
row=int((seam-y0)); 
ai=im[seam-40:seam-10,1000:1650].reshape(-1,3).mean(0)
rj=jr[row+10:row+40,150:W-150,:3].reshape(-1,3).mean(0)
gain=np.clip(ai/rj,0.88,1.12);print('gain',gain)
layer=np.zeros((h,w,3),np.float32);al=np.zeros((h,w),np.float32)
ys0=max(0,y0);layer[ys0:bottom,x0:x0+W]=jr[ys0-y0:,:,:3]*gain;al[ys0:bottom,x0:x0+W]=jr[ys0-y0:,:,3]/255
yy,xx=np.mgrid[0:h,0:w]
ell=(((xx-1312)/455.0)**2+((yy-2090)/195.0)**2)
clip=np.where(yy>2090,np.clip((1.0-ell)*12,0,1),1.0).astype(np.float32)
al*=clip
# vertical feather above seam
ramp=np.clip((np.arange(h)-(seam-35))/70.0,0,1)
al*=ramp[:,None]
# base shadow on cardigan under jar not needed (hands cover)
out=im.astype(np.float32)*(1-al[...,None])+layer*al[...,None]
# protect fingers / hand
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);H,S,V=[hsv[...,i].astype(int) for i in range(3)]
skin=((H>=3)&(H<=24)&(S>=45)&(S<=210)&(V>=85))|((V<105)&((H<12)|(H>165))&(S>60))
reg=np.zeros((h,w),np.uint8);reg[1850:,:]=1
excl=np.zeros((h,w),np.uint8)
cv2.fillPoly(excl,[np.array([(905,1850),(1800,1850),(1800,2170),(1000,2170),(905,2100)],np.int32)],1)
keep=(skin&(reg>0)&(excl==0)).astype(np.uint8)
keep=cv2.morphologyEx(keep,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
# thumb on right edge (nail near 1790,1700) and right hand
kr=((H>=3)&(H<=24)&(S>=45)&(V>=85)|((V<105)&((H<12)|(H>165))&(S>60))).astype(np.uint8)
regr=np.zeros((h,w),np.uint8);regr[1480:1900,1760:1950]=1
keep=np.clip(keep+kr*regr,0,1).astype(np.uint8)
cv2.imwrite('/tmp/nb/keep6.png',cv2.resize(keep*255,(540,675)))
ka=cv2.GaussianBlur(keep.astype(np.float32),(0,0),1.5)[...,None]
# only keep where new jar actually changed pixels
changed=(al>0.02).astype(np.float32)[...,None]
out=out*(1-ka*changed)+im.astype(np.float32)*ka*changed
cv2.imwrite('slide6-new.png',np.clip(out,0,255).astype(np.uint8))
cv2.imwrite('/tmp/nb/n6.png',cv2.resize(np.clip(out,0,255).astype(np.uint8),(1080,1350)))
