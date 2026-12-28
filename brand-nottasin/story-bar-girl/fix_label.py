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
def apply(out,tq,poly_extra=None,a0=.035,a1=.965,b0=.02,b1=.98,tb0=-.025,tb1=1.0,feather=2.0):
    sq=inner(SQ,a0,a1,b0,b1);tqi=inner(tq,a0,a1,tb0,tb1)
    M=cv2.getPerspectiveTransform(sq,tqi)
    warp=cv2.warpPerspective(s,M,(W,H),flags=cv2.INTER_CUBIC)
    m=np.zeros((H,W),np.uint8);cv2.fillConvexPoly(m,tqi.astype(np.int32),255);m=m.astype(np.float32)/255
    b,gg,r=[g[...,i].astype(int) for i in range(3)]
    legging=(np.maximum(np.maximum(b,gg),r)<42)
    wall=(r>gg*2.0)&(gg<75)&(r<150)
    bg=(legging|wall|(cv2.dilate(BIG,np.ones((5,5),np.uint8))>0)).astype(np.uint8)
    bg=cv2.morphologyEx(bg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    m*=(1-(cv2.dilate(BIG,np.ones((5,5),np.uint8))>0))
    if poly_extra is not None:
        pm=np.zeros((H,W),np.uint8);cv2.fillPoly(pm,[np.int32(poly_extra)],255);m*=pm/255.
    m=cv2.erode(m,np.ones((3,3)));m=cv2.GaussianBlur(m,(0,0),feather)
    sel=m>0.9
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
out,m1=apply(out,low,a0=.035,a1=.965)
out,m2=apply(out,up,poly_extra=bagpoly,a0=.0,a1=.965)
cv2.imwrite('fixed.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,95])
cv2.imwrite('fix_a.png',out[1350:1800,0:760]);cv2.imwrite('fix_b.png',out[1800:2312,330:1100])
cv2.imwrite('skin.png',skin(g)*255)
