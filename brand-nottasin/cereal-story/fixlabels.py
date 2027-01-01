import cv2,numpy as np
g=cv2.imread('src-v4.jpg');h,w=g.shape[:2]
def blur_norm(img,m,s):
    mm=cv2.GaussianBlur(m,(0,0),s)+1e-4
    return cv2.GaussianBlur(img*m[...,None],(0,0),s)/mm[...,None]
def paste(warp,wmask,edge_p0,edge_n,off,gcopy,feather=5,er=25,poly=None):
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    keep=((xx-edge_p0[0])*edge_n[0]+(yy-edge_p0[1])*edge_n[1])>=off
    if poly is not None:
        pm=np.zeros((h,w),np.uint8);cv2.fillPoly(pm,[np.array(poly,np.int32)],1);wmask=wmask*pm
    m=cv2.erode(wmask,np.ones((er,er),np.uint8)).astype(np.float32)*keep
    m=cv2.GaussianBlur(m,(0,0),feather)
    gf=gcopy.astype(np.float32);wf=warp.astype(np.float32)
    mm=(m>0.5).astype(np.float32)
    ratio=blur_norm(gf,mm,35)/(blur_norm(wf,mm,35)+1)
    ratio=np.clip(ratio,0.75,1.3)
    wf=np.clip(wf*ratio,0,255)
    return gf*(1-m[...,None])+wf*m[...,None]
out=g.copy()
# milbites: SIFT homography in crop coords (offset 0,100)
H=np.load('/tmp/nb/H_milbites.npy');T=np.array([[1,0,0],[0,1,100],[0,0,1]],np.float64)
r=cv2.imread('../pack-originals-website/milbites-front.jpg')
Hf=T@H
wp=cv2.warpPerspective(r,Hf,(w,h),flags=cv2.INTER_CUBIC)
nz=(r.min(2)<240).astype(np.uint8)*255
wm=cv2.warpPerspective(nz,Hf,(w,h))>128
wm=wm.astype(np.uint8)
d=np.array([-315,360],np.float32);d/=np.linalg.norm(d);n=(-d[1]*-1, d[0]*-1)
n=np.array([-0.75,-0.66],np.float32)
out=paste(wp,wm,(755,595),n,125,out,er=45)
out=out.astype(np.uint8)
# milchocs
r2=cv2.imread('../pack-originals-website/milchocs-front.jpg')
H2=np.load('/tmp/nb/H_milchocs.npy');T2=np.array([[1,0,0],[0,1,900],[0,0,1]],np.float64)
Hc=T2@H2
wp2=cv2.warpPerspective(r2,Hc,(w,h),flags=cv2.INTER_CUBIC)
nz2=np.full(r2.shape[:2],255,np.uint8)
wm2=(cv2.warpPerspective(nz2,Hc,(w,h))>128).astype(np.uint8)
poly=[(0,1235),(190,1225),(300,1190),(450,1200),(446,1545),(440,1640),(260,1588),(0,1508)]
out=paste(wp2,wm2,(615,1158),np.array([-0.94,-0.33],np.float32),60,out,er=11,poly=poly,feather=7)
cv2.imwrite('step1_v4.png',out.astype(np.uint8))
