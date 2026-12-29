from PIL import Image,ImageDraw,ImageFont,ImageFilter
im=Image.open('swap1.png').convert('RGB')
im=im.resize((int(im.width*1600/im.height),1600),Image.LANCZOS)
TW=3840;ex=TW-im.width
strip=im.crop((0,0,40,1600)).resize((ex+40,1600),Image.BILINEAR).filter(ImageFilter.GaussianBlur(20))
canvas=Image.new('RGB',(TW,1600));canvas.paste(strip,(0,0));canvas.paste(im,(ex,0))
d=ImageDraw.Draw(canvas)
F=lambda n,s:ImageFont.truetype(f'/tmp/nb/fonts/{n}.ttf',s)
TEAL=(64,112,106);G=(98,108,108);x=260
t="INDIA'S HARD WATER CARE BRAND";xx=x;f=F('jost500',50)
for ch in t:
    d.text((xx,300),ch,font=f,fill=(84,122,118));xx+=d.textlength(ch,font=f)+7
d.text((x,430),'Better Hair Starts',font=F('fraunces600',172),fill=TEAL)
d.text((x,602),'At The Source.',font=F('fraunces600',172),fill=TEAL)
d.text((x,860),'Targeted Care For Hard Water And',font=F('jost400',64),fill=G)
d.text((x,960),'Everyday City Living.',font=F('jost400',64),fill=G)
bx,by,bw,bh=x,1130,600,182
d.rounded_rectangle((bx,by,bx+bw,by+bh),radius=bh//2,fill=(62,125,122))
d.text((bx+bw/2-50,by+bh/2),'Find Your Fix',font=F('jost500',66),fill=(255,255,255),anchor='mm')
ax=bx+bw-90;ay=by+bh/2
d.line((ax-26,ay,ax+22,ay),fill=(255,255,255),width=7);d.line((ax+2,ay-20,ax+24,ay),fill=(255,255,255),width=7);d.line((ax+2,ay+20,ax+24,ay),fill=(255,255,255),width=7)
canvas.save('hydrinse-girl-banner-3840x1600.png');canvas.convert('RGB').save('hydrinse-girl-banner.pdf',resolution=300)
canvas.resize((1920,800)).save('/tmp/nb/banner.png')
