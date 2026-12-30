from PIL import Image
import numpy as np,cv2
NEW=np.array([0,66,75],np.float32)
src='website-banner/slide%d-FINAL-desktop-1920x800.png'
BTN={1:(230,1150,880,1340),2:(230,1130,900,1320),3:(230,1040,900,1230)}
for i in (1,2,3):
    a=np.array(Image.open(src%i).convert('RGB')).astype(np.float32);H,W=a.shape[:2]
    lum=a.mean(2)
    reg=np.zeros((H,W),bool);reg[:,:1800]=True
    if i==2: reg[:,1600:]=False; reg[480:900,1600:1800]=True
    x0,y0,x1,y1=BTN[i];reg[y0:y1,x0:x1]=False
    bg=cv2.medianBlur(a.astype(np.uint8),101).astype(np.float32);bl=bg.mean(2)
    teal=(a[...,2]>=a[...,0]-4)            # text is teal, hair is brown
    tl=95.0
    al=np.clip((bl-lum)/(bl-tl),0,1)
    al=np.where(reg&teal,al,0)[...,None]
    out=bg*(1-al)+NEW*al
    res=np.where(al>0,out,a)
    Image.fromarray(np.clip(res,0,255).astype(np.uint8)).save('finals-4/slide%d-darkteal-3840x1600.png'%i)
