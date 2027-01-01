import cv2,numpy as np
S='../v21-updated/slide3.png'
im=cv2.imread(S);h,w=im.shape[:2]
jar=cv2.imread('real-jar-cutout.png',cv2.IMREAD_UNCHANGED)
# keep swirl text positions: text is baked; so we only replace old-jar area, and text STOP. top-left & bottom text outside jar
JH=1620;JW=int(jar.shape[1]*JH/jar.shape[0])
jr=cv2.resize(jar,(JW,JH),interpolation=cv2.INTER_AREA)
ang=-9
pad=300
canvas=np.zeros((JH+2*pad,JW+2*pad,4),np.uint8);canvas[pad:pad+JH,pad:pad+JW]=jr
M=cv2.getRotationMatrix2D((canvas.shape[1]/2,canvas.shape[0]/2),ang,1)
rot=cv2.warpAffine(canvas,M,(canvas.shape[1],canvas.shape[0]),flags=cv2.INTER_CUBIC)
cx,cy=1060,1340
x0=cx-rot.shape[1]//2;y0=cy-rot.shape[0]//2
out=im.astype(np.float32)
al=np.zeros((h,w),np.float32);layer=np.zeros((h,w,3),np.float32)
sx0,sy0=max(0,x0),max(0,y0);sx1,sy1=min(w,x0+rot.shape[1]),min(h,y0+rot.shape[0])
sub=rot[sy0-y0:sy1-y0,sx0-x0:sx1-x0]
al[sy0:sy1,sx0:sx1]=sub[...,3]/255.;layer[sy0:sy1,sx0:sx1]=sub[...,:3]
# soft contact shadow around jar
sh=cv2.GaussianBlur(al,(0,0),40);sh=np.clip(sh*1.1,0,1)*0.30
out=out*(1-sh[...,None])
out=out*(1-al[...,None])+layer*al[...,None]
cv2.imwrite('slide3-try.png',out.astype(np.uint8))
cv2.imwrite('/tmp/nb/t3.png',cv2.resize(out.astype(np.uint8),(1080,1350)))
