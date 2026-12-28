import cv2,numpy as np
g=cv2.imread('g2.jpg');s=cv2.imread('/home/user/livemap-realesate/brand-nottasin/products-all/choco-peanut-fudge-bar-box-of-8/01.jpg')
H,W=g.shape[:2]
SQ=np.float32([(697,944),(1213,879),(1244,1068),(719,1138)])  # TL TR BR BL
def bil(q,a,b):
    TL,TR,BR,BL=q
    top=TL+(TR-TL)*a; bot=BL+(BR-BL)*a
    return top+(bot-top)*b
def inner(q,a0,a1,b0,b1):
    return np.float32([bil(q,a0,b0),bil(q,a1,b0),bil(q,a1,b1),bil(q,a0,b1)])
def skin(img):
    b,gg,r=[img[...,i].astype(int) for i in range(3)]
    return ((r>140)&(gg>85)&(r-gg>38)&(r-gg<90)&(b>60)&(gg-b>12)).astype(np.uint8)
def bigskin(img):
    sk=skin(img);sk=cv2.morphologyEx(sk,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(sk)
    out=np.zeros_like(sk)
    for i in range(1,n):
        if st[i,4]>9000: out[l==i]=1
    return out
BIG=bigskin(g)
def src_alpha(q):
    e=inner(q,-.01,1.015,-.01,1.015)
    pm=np.zeros(s.shape[:2],np.uint8);cv2.fillConvexPoly(pm,e.astype(np.int32),255)
    white=((s.min(axis=2)>=228)|(pm==0)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(white)
    outside=np.zeros_like(white)
    for k in range(1,n):
        x,y,w,h,a=st[k]
        if (l[y:y+h,x:x+w]==k)[:,:].any() and ((l[0,:]==k).any() or (l[-1,:]==k).any() or (l[:,0]==k).any() or (l[:,-1]==k).any()): outside[l==k]=1
    a=(1-outside).astype(np.float32)*(pm/255.)
    a=cv2.erode(a,np.ones((3,3)));return a,e
SA,SE=src_alpha(SQ)
def apply(out,tq,poly_extra=None,feather=1.6):
    tqe=inner(tq,-.01,1.015,-.01,1.015)
    M=cv2.getPerspectiveTransform(SE,tqe)
    warp=cv2.warpPerspective(s,M,(W,H),flags=cv2.INTER_CUBIC)
    m=cv2.warpPerspective(SA,M,(W,H),flags=cv2.INTER_LINEAR)
    b,gg,r=[g[...,i].astype(int) for i in range(3)]
    bigc=cv2.morphologyEx(BIG,cv2.MORPH_CLOSE,np.ones((31,31),np.uint8))
    # fill holes (navel) in belly region
    cnt,_=cv2.findContours(bigc,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);fill=np.zeros_like(bigc);cv2.drawContours(fill,cnt,-1,1,-1)
    # restrict fill to large blobs
    m*=(1-(cv2.dilate(fill,np.ones((5,5),np.uint8))>0))
    legging=(np.maximum(np.maximum(b,gg),r)<42).astype(np.uint8)
    q=np.zeros((H,W),np.uint8);cv2.fillConvexPoly(q,tqe.astype(np.int32),255)
    border=(q>0)&(cv2.erode(q,np.ones((25,25),np.uint8))==0)
    m*=(1-(legging&border).astype(np.float32))
    if poly_extra is not None:
        pm=np.zeros((H,W),np.uint8);cv2.fillPoly(pm,[np.int32(poly_extra)],255);m*=pm/255.
    m=cv2.GaussianBlur(m,(0,0),feather)
    sel=m>0.95
    for c in range(3):
        k=g[...,c][sel].mean()/max(warp[...,c][sel].mean(),1)
        warp[...,c]=np.clip(warp[...,c]*np.clip(k,.85,1.15),0,255)
    return (out*(1-m[...,None])+warp*m[...,None]).astype(np.uint8),m
# lower bar
TLl=np.float32((335,2113));TRl=np.float32((852,1824));BLl=np.float32((425,2290));BRl=BLl+(TRl-TLl)
low=np.float32([TLl,TRl,BRl,BLl])
Hv=np.float32((99,177));TRu=np.float32((452,1383));BRu=TRu+Hv;Lv=TRl-TLl
up=np.float32([TRu-Lv,TRu,BRu,BRu-Lv])
bagpoly=[(0,0),(1398,0),(1398,1560),(560,1590),(520,1622),(470,1652),(400,1690),(300,1718),(200,1740),(100,1750),(0,1756)]
out=g.copy()
out,m1=apply(out,low)
out,m2=apply(out,up,poly_extra=bagpoly)
cv2.imwrite('fixed.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,95])
cv2.imwrite('c1.png',out[1380:1700,0:600]);cv2.imwrite('c2.png',out[1780:2000,650:1000]);cv2.imwrite('c3.png',out[1950:2312,320:760]);cv2.imwrite('fix_a.png',out[1350:1800,0:760]);cv2.imwrite('fix_b.png',out[1800:2312,330:1100])
cv2.imwrite('skin.png',skin(g)*255)
