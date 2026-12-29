from PIL import Image,ImageDraw,ImageFont
import numpy as np,cv2,math
OX,OY=1762,373;SX,SY=2390,179
a=np.array(Image.open('gemini-source.png').convert('RGB'))
g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype(np.float32)
cx,cy=2873,1168
pts=[];import math as _m
for k in range(8):
    r=52 if k%2==0 else 20;ang=_m.radians(-90+45*k);pts.append((cx+r*_m.cos(ang),cy+r*_m.sin(ang)))
M=np.zeros(g.shape,np.uint8);cv2.fillPoly(M,[np.array(pts,np.int32)],255);M=cv2.dilate(M,np.ones((15,15),np.uint8))
skin=((a[...,0].astype(int)-a[...,2].astype(int))>25)
k=((M==0)&skin).astype(np.float32)[...,None]
af=a.astype(np.float32)
num=cv2.GaussianBlur(af*k,(0,0),22);den=cv2.GaussianBlur(k,(0,0),22)[...,None] if False else cv2.GaussianBlur(k[...,0],(0,0),22)[...,None]
fill=num/np.maximum(den,1e-3)
fill=fill+np.random.default_rng(1).normal(0,1.6,fill.shape)
soft=cv2.GaussianBlur(M.astype(np.float32)/255,(0,0),3)[...,None]
a=np.clip(af*(1-soft)+fill*soft,0,255).astype(np.uint8)
Image.fromarray(a).save('base_nowm.png')
