import cv2,numpy as np,json,sys
P=json.load(open('lab_params.json'))
g=cv2.imread('w2_clean2.png');H,W=g.shape[:2]
ox,oy=1850,650
Yg,Xg=np.mgrid[0:H,0:W]
zx=(Xg-ox)*2.0;zy=(Yg-oy)*2.0
ph=np.deg2rad(30);O=(500,590)
dx=zx-O[0];dy=zy-O[1]
u=dx*np.cos(ph)-dy*np.sin(ph);v=dx*np.sin(ph)+dy*np.cos(ph)
blk=(u>-14)&(u<225)&(v>-95)&(v<125)
Hb=(zx>512)&(zx<618)&(zy>728)&(zy<832)
Mb=(zx>570)&(zx<628)&(zy>696)&(zy<732)
Cb=(zx>255)&(zx<352)&(zy>318)&(zy<358)
reg=blk|Hb|Mb|Cb
B,G_,R=[g[...,i].astype(int) for i in range(3)]
light=(R>100)&(B>140)&(G_>140)&(np.abs(G_-B)<45)
m=(reg&light).astype(np.uint8)
m=cv2.dilate(m*255,np.ones((5,5),np.uint8))&(reg*255).astype(np.uint8)
clean=cv2.inpaint(g,m,5,cv2.INPAINT_TELEA)
s=cv2.imread('shop_clean.png');txt=cv2.imread('shop_txtmask.png',0)>0
al=np.clip((s[...,2].astype(np.float32)-70)/130,0,1)*txt
els=dict(BLK=(485,688,160,195),H=(398,840,88,88),CARE=(471,396,42,78))
layer=np.zeros((1000,1000),np.float32)
for k,(zxc,zyc,sc,phi) in P.items():
    x,y,w,h=els[k];cx,cy=x+w/2,y+h/2
    a=np.zeros_like(al);a[y:y+h,x:x+w]=al[y:y+h,x:x+w]
    p=np.deg2rad(phi);c,sn=np.cos(p),np.sin(p)
    M=np.float32([[sc*c,sc*sn,zxc-(sc*c*cx+sc*sn*cy)],[-sc*sn,sc*c,zyc-(-sc*sn*cx+sc*c*cy)]])
    layer=np.maximum(layer,cv2.warpAffine(a,M,(1000,1000),flags=cv2.INTER_LINEAR))
L=cv2.resize(layer,(500,500),interpolation=cv2.INTER_AREA)[...,None]
out=clean.copy()
sub=out[650:1150,1850:2350].astype(np.float32)
sub=sub*(1-L)+np.array([250,250,248],np.float32)*L
out[650:1150,1850:2350]=sub.astype(np.uint8)
cv2.imwrite('lab_out.png',out)
cv2.imwrite('lab_z.png',cv2.resize(out[650:1150,1850:2350],(1000,1000),interpolation=cv2.INTER_CUBIC))
