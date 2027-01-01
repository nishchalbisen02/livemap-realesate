import cv2,numpy as np
im=cv2.imread('step1_v4.png');h,w=im.shape[:2]
HOR=1913
f=im.astype(np.float32)
# ---- wall: 2D smooth reference via iterative normalized convolution
ref=np.median(f[:,1250:1440],axis=1);ref=cv2.GaussianBlur(ref[:,None,:],(0,0),15)[:,0,:]
refimg=np.repeat(ref[:,None,:],w,axis=1)
fs=cv2.GaussianBlur(f,(0,0),1.2)
for it in range(5):
    d=np.linalg.norm(fs-refimg,axis=2)
    wt=(np.exp(-(d/(14.0+7*it))**2)).astype(np.float32);wt[HOR:]=0
    num=cv2.GaussianBlur(fs*wt[...,None],(0,0),70);den=cv2.GaussianBlur(wt,(0,0),70)[...,None]+1e-3
    est=num/den
    refimg=np.where(den>0.02,est,refimg)
d=np.linalg.norm(fs-refimg,axis=2)
ww=np.exp(-(d/26.0)**2).astype(np.float32);ww[HOR:]=0
reflab=cv2.cvtColor(np.clip(refimg,0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
tgt=reflab.copy();tgt[...,0]=reflab[...,0]+8;tgt[...,1]=131;tgt[...,2]=141
tgtbgr=cv2.cvtColor(np.clip(tgt,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
out=f+ww[...,None]*(tgtbgr-refimg)
# ---- table tiles
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(np.float32)
H,S,V=hsv[...,0],hsv[...,1],hsv[...,2]
tile=((H<=13)|(H>=172)).astype(np.float32)*np.clip((S-10)/25,0,1)*np.clip((V-90)/30,0,1)*(S<115)
tile2=((H<=10)&(S>=115)&(S<180)&(V>95)&(V<215)).astype(np.float32)*np.clip((S-110)/10,0,1)
tile=np.maximum(tile,tile2*0.9)
tile[:HOR]=0
tile=cv2.GaussianBlur(tile,(0,0),1.2)
tile*=0
tl=cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
tl2=tl.copy();tl2[...,0]=np.clip(tl[...,0]+10,0,255);tl2[...,1]=128.5;tl2[...,2]=140
tb=cv2.cvtColor(np.clip(tl2,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
out=out*(1-tile[...,None])+tb*tile[...,None]
# ---- salmon shadow patches -> neutral cream shadow
lb=cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
a_=lb[...,1]-128;b_=lb[...,2]-128
sal=((a_>13)&(b_<1.4*a_)&(V>120)).astype(np.float32);sal[:HOR+3]=0
bw=((S>120)&(V<170)&((H>=165)|(H<=8))).astype(np.uint8);bw=cv2.dilate(cv2.morphologyEx(bw,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)),np.ones((25,25),np.uint8))
sal[bw>0]=0
sal=cv2.GaussianBlur(sal,(0,0),2.5)
lb2=lb.copy();lb2[...,1]=128.5;lb2[...,2]=140
sb=cv2.cvtColor(np.clip(lb2,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
out=out*(1-sal[...,None])+sb*sal[...,None]
# ---- grid lines: long straight thin structures only
res=np.clip(out,0,255).astype(np.uint8)
gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
bh=cv2.morphologyEx(gray,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23)))
b=((bh>12)&(S<115)&(H<=14)).astype(np.uint8)*255
b[:HOR+3]=0
# exclude bowl (deep maroon big region)
bowl=((S>120)&(V<170)&((H>=165)|(H<=8))).astype(np.uint8)
bowl=cv2.morphologyEx(bowl,cv2.MORPH_OPEN,np.ones((9,9),np.uint8));bowl=cv2.dilate(bowl,np.ones((25,25),np.uint8))
b[bowl>0]=0
L=71;keep=np.zeros_like(b)
for ang in range(0,180,3):
    k=np.zeros((L,L),np.uint8);c=L//2;t=np.deg2rad(ang)
    cv2.line(k,(int(c-c*np.cos(t)),int(c-c*np.sin(t))),(int(c+c*np.cos(t)),int(c+c*np.sin(t))),1,1)
    keep|=cv2.morphologyEx(b,cv2.MORPH_OPEN,k)
keep=cv2.dilate(keep,np.ones((5,5),np.uint8))&b
keep=cv2.dilate(keep,np.ones((3,3),np.uint8))
lmf=cv2.GaussianBlur(keep.astype(np.float32)/255,(0,0),1.0)*0.75
lum=gray.astype(np.float32)/np.median(gray[HOR+10:][keep[HOR+10:]>0])
mc=np.clip(np.array([45,41,145],np.float32)[None,None,:]*np.clip(lum,0.7,1.25)[...,None],0,255)
out=out*(1-lmf[...,None])+mc*lmf[...,None]
np.save('/tmp/nb/ww4.npy',ww);np.save('/tmp/nb/tile4.npy',tile)
cv2.imwrite('/tmp/nb/linemask.png',keep)
cv2.imwrite('/tmp/nb/stepR4.png',np.clip(out,0,255).astype(np.uint8))
