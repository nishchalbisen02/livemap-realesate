from PIL import Image
import numpy as np,cv2
NEW=np.array([0,66,75],np.float32)
J=[('3-softener-banner-GEMINI-label-fixed-whitecap-3840x1600.png','1-softener',(230,2050,280,1100),(240,1290,1150,1400)),
('10-oil-banner-ingredient-circles-3840x1400.png','2-oil-circles',(1880,3800,200,950),None),
('11-ingredients-flatlay-banner-3840x1600.png','3-flatlay',(2430,3800,250,1060),None),
('1b-hero-both-products-leaning-3840x1600.png','4-hero-leaning',(230,1900,150,1110),None)]
for f,n,(x0,x1,y0,y1),btn in J:
    a=np.array(Image.open(f).convert('RGB')).astype(np.float32);H,W=a.shape[:2]
    lum=a.mean(2);reg=np.zeros((H,W),bool);reg[y0:y1,x0:x1]=True
    if btn: bx0,bx1,by0,by1=btn;reg[by0:by1,bx0:bx1]=False
    bg=cv2.medianBlur(a.astype(np.uint8),101).astype(np.float32);bl=bg.mean(2)
    teal=(a[...,2]>=a[...,0]-6)
    tl=float(np.percentile(lum[reg&teal],1))
    al=np.clip((bl-lum)/np.maximum(bl-tl,25),0,1)
    al=np.where(reg&teal,al,0)[...,None]
    out=np.where(al>0,bg*(1-al)+NEW*al,a)
    Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(f'finals-5/{n}-darkteal.png');print(n,tl)
