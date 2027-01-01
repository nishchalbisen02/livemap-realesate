import cv2,numpy as np
S='../v21-updated/'
def lab(p):return cv2.cvtColor(p,cv2.COLOR_BGR2LAB).astype(np.float32)
# reference spread colour from slide 6 spoon + jar spread and slide 3
ref=[];
for n,b in ((6,(1180,500,1480,700)),(3,(520,640,1300,900))):
    im=cv2.imread(S+f'slide{n}.png');x0,y0,x1,y1=b;p=lab(im[y0:y1,x0:x1]).reshape(-1,3)
    hsv=cv2.cvtColor(im[y0:y1,x0:x1],cv2.COLOR_BGR2HSV).reshape(-1,3)
    m=(hsv[:,1]<90)&(hsv[:,2]>170);ref.append(np.median(p[m],axis=0))
ref=np.mean(ref,axis=0);print('ref lab',ref)
def spread_mask(im,n):
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);L=lab(im)
    h,s,v=hsv[...,0].astype(int),hsv[...,1].astype(int),hsv[...,2].astype(int)
    if n==5:
        m=(s>25)&(s<135)&(v>150)&(h>=5)&(h<=30)
        m[:330,:]=False  # spoon handle/text area handled by colour
    else:
        m=(s>20)&(s<110)&(v>150)&(L[...,1]>139)&(h<=17)   # pinker-than-pancake
    m=m.astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))
    return m
for n in (4,5):
    im=cv2.imread(S+f'slide{n}.png');m=spread_mask(im,n)
    cv2.imwrite(f'/tmp/nb/m{n}.png',cv2.resize(m*255,(540,675)))
    L=lab(im);mm=m>0;cur=np.median(L[mm],axis=0);print(n,'cur',cur,mm.mean())
    out=L.copy()
    # match chroma: shift a,b by delta, keep luminance structure (slight L shift)
    d=ref-cur
    a=cv2.GaussianBlur(m.astype(np.float32),(0,0),5)[...,None]
    sh=np.zeros_like(L);sh[...,0]=d[0]*0.6;sh[...,1]=d[1];sh[...,2]=d[2]
    out=np.clip(L+sh*a,0,255)
    res=cv2.cvtColor(out.astype(np.uint8),cv2.COLOR_LAB2BGR)
    cv2.imwrite(f'slide{n}-new.png',res)
    cv2.imwrite(f'/tmp/nb/g{n}.png',cv2.resize(res,(1080,1350)))
