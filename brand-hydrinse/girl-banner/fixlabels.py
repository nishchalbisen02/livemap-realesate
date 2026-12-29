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
x0,y0,x1,y1=OX+128,OY+381,OX+248,OY+470
sub=a[y0:y1,x0:x1];gs=cv2.cvtColor(sub,cv2.COLOR_RGB2GRAY).astype(np.float32);loc=cv2.medianBlur(gs.astype(np.uint8),15).astype(np.float32)
mk=cv2.dilate((np.abs(gs-loc)>14).astype(np.uint8)*255,np.ones((5,5),np.uint8));m2=np.zeros(a.shape[:2],np.uint8);m2[y0:y1,x0:x1]=mk;a=cv2.inpaint(a,m2,4,cv2.INPAINT_TELEA)
# softener erase inside rotated rectangle only
th=math.radians(33);ux=(math.cos(th),-math.sin(th));uy=(math.sin(th),math.cos(th))  # local x (along text, up-right), local y (down)
ox,oy=SX+214,SY+372
def P(lx,ly):return (ox+lx*ux[0]+ly*uy[0],oy+lx*ux[1]+ly*uy[1])
poly=np.array([P(-2,-34),P(140,-34),P(140,112),P(-2,112)],np.int32)
poly_mask=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(poly_mask,[poly],255)
sub=a.astype(int);white=(sub[...,0]>110)&(sub[...,1]>165)&(sub[...,2]>165)&(sub[...,0]<250)&(poly_mask>0)
# exclude finger/skin region
mk=cv2.dilate(white.astype(np.uint8)*255,np.ones((7,7),np.uint8));mk=cv2.bitwise_and(mk,poly_mask)
a=cv2.inpaint(a,mk,5,cv2.INPAINT_TELEA)
img=Image.fromarray(a).convert('RGBA');S=6
def place(img,items,ox,oy,angle,size):
    L=Image.new('RGBA',(size[0]*S,size[1]*S),(0,0,0,0));dr=ImageDraw.Draw(L)
    for t,fn,fs,col,x,y in items:dr.text((x*S,y*S),t,font=ImageFont.truetype(f'/tmp/nb/fonts/{fn}.ttf',fs*S),fill=col)
    pad=Image.new('RGBA',(size[0]*S*2,size[1]*S*2),(0,0,0,0));pad.paste(L,(size[0]*S,size[1]*S))
    R=pad.rotate(angle,resample=Image.BICUBIC,center=(size[0]*S,size[1]*S));R=R.resize((R.width//S,R.height//S),Image.LANCZOS)
    img.alpha_composite(R,(int(ox-size[0]),int(oy-size[1])))
CREAM=(236,232,218,255);WH=(240,244,240,255)
place(img,[('PRE-WASH SCALP','jakarta700',9,CREAM,0,0),('TREATMENT','jakarta700',9,CREAM,0,13)],OX+150,OY+384,-5,(120,60))
place(img,[('150ML','jakarta700',8,CREAM,0,0)],OX+150,OY+456,-5,(60,20))
tag=Image.new('RGBA',(100*S,16*S),(0,0,0,0));td=ImageDraw.Draw(tag);td.rectangle((0,0,92*S,12*S),fill=(222,198,120,255));td.text((4*S,2*S),'PEPTIDE + HERBAL REPAIR OIL',font=ImageFont.truetype('/tmp/nb/fonts/jakarta700.ttf',6*S),fill=(40,52,52,255))
pad=Image.new('RGBA',(tag.width*2,tag.height*2),(0,0,0,0));pad.paste(tag,(tag.width//2,tag.height//2));pr=pad.rotate(-5,resample=Image.BICUBIC,center=(tag.width,tag.height));pr=pr.resize((pr.width//S,pr.height//S),Image.LANCZOS)
img.alpha_composite(pr,(OX+100,OY+424))
# softener text: pivot at top-left of INSTANT; baseline origin (214,372) minus 25 along local down
tlx,tly=ox-25*uy[0],oy-25*uy[1]
place(img,[('INSTANT','fraunces',26,WH,0,0),('HARD WATER','jost',13,WH,2,32),('SOFTENER','jost',13,WH,2,49),
           ('Bath Enhancer Infused with','jost',7,WH,2,74),('Aloe Vera, Green Tea, Hyaluronic Acid','jost',6,WH,2,84),('500ML','jost',6,WH,2,114)],tlx,tly,33,(220,170))
img.convert('RGB').save('stage2.png')
img.convert('RGB').crop((SX,SY,SX+449,SY+612)).save('/tmp/nb/soft2.png')
