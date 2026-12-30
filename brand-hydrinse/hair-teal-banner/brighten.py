from PIL import Image,ImageDraw,ImageFont
import numpy as np,cv2
c=np.array(Image.open('base-noText.png').convert('RGB'));H,W=c.shape[:2]
ycc=cv2.cvtColor(c,cv2.COLOR_RGB2YCrCb);Y,Cr,Cb=[ycc[...,i].astype(int) for i in range(3)]
skin=((Cr>135)&(Cr<180)&(Cb>85)&(Cb<130)&(Y>60)).astype(np.uint8)
roi=np.zeros((H,W),np.uint8);roi[0:560,2740:W]=1;skin*=roi
skin=cv2.morphologyEx(skin,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));skin=cv2.morphologyEx(skin,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))
m=cv2.GaussianBlur(skin.astype(np.float32),(0,0),6)[...,None]
lab=cv2.cvtColor(c,cv2.COLOR_RGB2LAB).astype(np.float32)
L=lab[...,0];Ln=L/255.0;L2=255*(Ln**0.60)*1.05   # lift mids
lab2=lab.copy();lab2[...,0]=np.clip(L2,0,255);lab2[...,1]=128+(lab[...,1]-128)*0.72;lab2[...,2]=128+(lab[...,2]-128)*0.70
out=cv2.cvtColor(np.clip(lab2,0,255).astype(np.uint8),cv2.COLOR_LAB2RGB).astype(np.float32)
res=c.astype(np.float32)*(1-m)+out*m
c=Image.fromarray(np.clip(res,0,255).astype(np.uint8));c.save('base-bright.png')
d=ImageDraw.Draw(c);F=lambda n,s:ImageFont.truetype(f'/tmp/nb/fonts/{n}.ttf',s)
TEAL=(48,98,92);G=(70,84,84);x=260
t="INDIA'S HARD WATER CARE BRAND";xx=x;f=F('jost500',62)
for ch in t:
    d.text((xx,280),ch,font=f,fill=(60,106,100));xx+=d.textlength(ch,font=f)+8
d.text((x,420),'Better Hair Starts',font=F('fraunces600',172),fill=TEAL)
d.text((x,592),'At The Source.',font=F('fraunces600',172),fill=TEAL)
d.text((x,850),'Targeted Care For Hard Water And',font=F('jost400',80),fill=G)
d.text((x,960),'Everyday City Living.',font=F('jost400',80),fill=G)
bx,by,bw,bh=x,1180,700,214
d.rounded_rectangle((bx,by,bx+bw,by+bh),radius=bh//2,fill=(62,125,122))
d.text((bx+bw/2-55,by+bh/2),'Find Your Fix',font=F('jost500',80),fill=(255,255,255),anchor='mm')
ax=bx+bw-105;ay=by+bh/2
d.line((ax-30,ay,ax+26,ay),fill=(255,255,255),width=9);d.line((ax+2,ay-24,ax+28,ay),fill=(255,255,255),width=9);d.line((ax+2,ay+24,ax+28,ay),fill=(255,255,255),width=9)
c.save('hydrinse-hair-teal-banner-3840x1600.png')
Image.open('hydrinse-hair-teal-banner-3840x1600.png').crop((2700,0,3840,700)).save('/tmp/nb/face_b.png')
Image.open('base-noText.png').crop((2700,0,3840,700)).save('/tmp/nb/face_a.png')
