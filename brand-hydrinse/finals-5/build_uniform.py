from PIL import Image,ImageDraw,ImageFont
import numpy as np,cv2
FW,FH=3840,1600
TEAL=(0,66,75);BTN=(62,125,122)
F=lambda n,s:ImageFont.truetype(f'/tmp/nb/fonts/{n}.ttf',s)
HS,SS,ES,ESP=104,60,44,6          # heading, sub, eyebrow sizes, eyebrow letter spacing
LX,RX=260,2450                    # text column x (left / right banners)
EY,HY,HSTEP=400,490,122           # eyebrow y, heading y, heading line step
SUBSTEP=90;BH=150;BGAP=70
def erase(img,rects):
    a=np.array(img.convert('RGB'));H,W=a.shape[:2]
    m=np.zeros((H,W),np.uint8)
    for x0,y0,x1,y1 in rects:m[y0:y1,x0:x1]=255
    k=6;sa=cv2.resize(a,(W//k,H//k),interpolation=cv2.INTER_AREA);sm=cv2.resize(m,(W//k,H//k),interpolation=cv2.INTER_NEAREST)
    sm=cv2.dilate(sm,np.ones((3,3),np.uint8))
    bg=cv2.inpaint(sa,sm,9,cv2.INPAINT_TELEA);bg=cv2.resize(bg,(W,H),interpolation=cv2.INTER_CUBIC)
    mf=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),6)[...,None]
    # keep fine grain from neighbourhood
    return Image.fromarray(np.clip(a*(1-mf)+bg*mf,0,255).astype(np.uint8))
def draw(img,x,eyebrow,head,sub,btn):
    d=ImageDraw.Draw(img);f=F('jost500',ES);xx=x
    for ch in eyebrow:
        d.text((xx,EY),ch,font=f,fill=TEAL);xx+=d.textlength(ch,font=f)+ESP
    y=HY
    for t in head:
        d.text((x,y),t,font=F('fraunces600',HS),fill=TEAL);y+=HSTEP
    y+=45
    for t in sub:
        d.text((x,y),t,font=F('jost400',SS),fill=TEAL);y+=SUBSTEP
    by=y+BGAP-SUBSTEP+60
    fb=F('jost500',58);tw=d.textlength(btn,font=fb);bw=int(tw+70+140+20)
    d.rounded_rectangle((x,by,x+bw,by+BH),radius=BH//2,fill=BTN)
    d.text((x+70,by+BH/2),btn,font=fb,fill='white',anchor='lm')
    ax=x+70+tw+45;ay=by+BH/2
    d.line((ax,ay,ax+42,ay),fill='white',width=7);d.line((ax+22,ay-18,ax+44,ay),fill='white',width=7);d.line((ax+22,ay+18,ax+44,ay),fill='white',width=7)
    return by,bw
spec=[
('1-softener','3-softener-banner-GEMINI-label-fixed-whitecap-3840x1600.png',[(230,260,2100,1110),(240,1150,1290,1400)],LX,
 "INSTANT HARD WATER SOFTENER",["Soft Water In Seconds.","No Filters. No Plumbing."],["Add, Stir, Bathe. It Works In Any Bathroom,","Rented Flat Or Hotel."],"Shop Water Softener"),
('2-oil','10-oil-banner-ingredient-circles-3840x1400.png',[(1880,200,3800,960),(1890,970,2600,1170)],RX,
 "NEW · RENEWAL PRE-WASH TREATMENT",["Hard Water Hits Your","Scalp. Renewal Helps It","Recover."],["Calms Dandruff And Itch, And Helps","Strengthen Hair Against Breakage"],"Try Renewal"),
('3-flatlay','11-ingredients-flatlay-banner-3840x1600.png',[(2430,250,3800,1060),(2440,1120,3150,1320)],RX,
 "WHAT\u2019S INSIDE",["Powered By Peptides","Rooted In Nature"],["A Peptide + Herbal Pre-Wash Scalp","Treatment For A Healthier Scalp","And Stronger Hair."],"Try Renewal"),
('4-hero-leaning','1b-hero-both-products-leaning-3840x1600.png',[(230,150,1900,1110),(240,1180,1180,1440)],LX,
 "INDIA\u2019S HARD WATER CARE BRAND",["Better Hair Starts","At The Source."],["Targeted Care For Hard Water And","Everyday City Living."],"Find Your Fix"),
('5-hair','hair-teal-banner/base-noText-v2.png',[],LX,
 "INDIA\u2019S HARD WATER CARE BRAND",["Better Hair Starts","At The Source."],["Targeted Care For Hard Water And","Everyday City Living."],"Find Your Fix")]
for n,f,rects,x,eb,h,s,b in spec:
    im=Image.open(f).convert('RGB')
    if rects: im=erase(im,rects)
    if n=='2-oil':
        sc=FH/im.height;im=im.resize((round(im.width*sc),FH),Image.LANCZOS).crop((0,0,FW,FH))
    by,bw=draw(im,x,eb,h,s,b);print(n,im.size,'button',by,bw)
    im.save(f'finals-5/uniform-{n}.png')
