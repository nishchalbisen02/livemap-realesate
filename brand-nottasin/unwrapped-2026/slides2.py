exec(open('build2.py').read())
# ===== 1 x =====
s=bgC('silk',seed=0.4,corners=((1,0),(0,1),(1,1)),rad=0.7);d=ImageDraw.Draw(s);addlogo(s,x=W-60-140)
d.text((60,330),'NOTTA SIN.',font=JX(44),fill=MAR)
head(d,[('2026',RED)],AN(400),52,360,0)
band(s,'UNWRAPPED.',AN(150),W/2-10,930,-3,MAR,CREAM,padx=50,pady=10)
block(d,"New products. Unexpected favourites. A few challenges. And a whole lot of chocolate.",JB(34),60,1060,820,RED,48)
save(s,'01-cover')
# ===== 2 bars =====
s=bgC('silk',seed=0.5,corners=((1,0),(0,1)),rad=0.65);d=ImageDraw.Draw(s);pass
head(d,[('WE RAISED',RED)],AN(135),60,150,0)
band(s,'THE BAR.',AN(135),400,390,-2,MAR,CREAM,padx=34,pady=8)
head(d,[('LITERALLY.',RED)],AN(135),60,455,0)
block(d,"We wanted to create nutrition bars that tasted like an indulgence, not a compromise. In August, we made it happen with four delicious variants.",JB(28),60,620,560,RED,38)
putc(s,sticker(J['almond-bar-box-clean2.png'],w=660,rot=-3),690,1090)
save(s,'02-bars')
# ===== 3 trio =====
s=bgM('ripple',rad=0.46,freq=3.0);d=ImageDraw.Draw(s);pass
head(d,[('THREE TURNED',CREAM),('OUT TO BE',CREAM),('BETTER THAN ONE.',GOLD)],AN(118),0,200,126,center=W/2)
block(d,"Our Rebel Trio emerged as your top pick. Apparently, choosing just one flavour was overrated!",JB(30),0,600,760,CREAM,42,center=W/2)
putc(s,sticker(J['hazelnut-spread-clean.png'],h=380,rot=-9),160,1130)
putc(s,sticker(J['almond-jar.png'],h=380,rot=9),920,1130)
putc(s,sticker(J['strawberry-jar-clean.png'],h=440,rot=0),540,1110)
save(s,'03-trio')
# ===== 4 twist =====
s=bgC('ripple',rad=0.46,freq=3.0);d=ImageDraw.Draw(s);pass
head(d,[('2026 HAD A',RED),('BERRY INTERESTING',MAR),('PLOT TWIST.',RED)],AN(104),0,170,114,center=W/2)
block(d,"Who would have thought that Choco Strawberry would outsell Choco Hazelnut on our website? You surprised us!",JB(30),0,540,780,RED,42,center=W/2)
putc(s,sticker(J['strawberry-jar-clean.png'],h=560,rot=-7),240,1030)
putc(s,sticker(J['hazelnut-spread-clean.png'],h=430,rot=8),860,1090)
band(s,'VS',AN(80),545,1000,-6,MAR,CREAM,padx=34,pady=6)
save(s,'04-twist')
# ===== 5 BTS =====
s=bgM('silk',seed=0.8,corners=((1,0),(0,1)),rad=0.7);d=ImageDraw.Draw(s);pass
head(d,[('NOT EVERYTHING',CREAM)],AN(112),60,150,0)
band(s,'WORKED THE',AN(112),370,375,-2,GOLD,DMAR,padx=34,pady=8)
head(d,[('FIRST TIME.',CREAM)],AN(112),60,430,0)
y=block(d,"Creating delicious food without added sugar is easier said than done.",JX(30),60,590,900,CREAM,40)
block(d,"Some recipes took us back to the drawing board. Others took us back to the kitchen. But compromising on taste was never an option.",JB(26),60,y+10,640,CREAM,36)
def ph(path,box,w,rot):
    im=Image.open(path).convert('RGBA').crop(box);im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS);return sticker(im,rot=rot,ol=14)
putc(s,ph('drive-bts-photos/bar-coating-1.jpg',(100,330,1000,1330),420,-5),270,1090)
putc(s,ph('drive-bts-photos/berry-bar-ready-to-be-coated.jpg',(0,500,899,1399),380,6),760,1130)
save(s,'05-bts')
# ===== 6 reach (alt text) =====
s=bgC('silk',seed=0.3,corners=((0,0),(1,1)),rad=0.65);d=ImageDraw.Draw(s);pass
head(d,[('WE MOVED INTO',RED)],AN(110),60,185,0)
band(s,'MORE NEIGHBOURHOODS.',AN(80),470,385,-2,MAR,CREAM,padx=30,pady=8)
block(d,"From online orders to your favourite quick-commerce platforms, finding Notta Sin became a little easier this year.",JB(30),60,470,700,RED,42)
save(s,'06-reach')
# ===== 7 x =====
s=bgM('ripple',rad=0.44,freq=3.2);d=ImageDraw.Draw(s)
head(d,[('OUR LONGEST',CREAM),('RELATIONSHIP?',CREAM),('CHOCOLATE.',GOLD)],AN(130),0,330,138,center=W/2)
head(d,[('OUR BIGGEST DISAGREEMENT?',CREAM),('ADDED SUGAR.',GOLD)],AN(66),0,790,76,center=W/2)
t="Some things just aren't meant to be together.";d.text((W/2-d.textlength(t,font=JB(32))/2,990),t,font=JB(32),fill=CREAM)
save(s,'07-chocolate')
# ===== 8 customers =====
s=bgC('silk',seed=0.9,corners=((1,0),(0,0.9)),rad=0.65);d=ImageDraw.Draw(s);pass
head(d,[('YOU MADE ROOM',RED),('FOR US IN YOUR DAY.',MAR)],AN(104),60,190,112)
y=block(d,"Your breakfast bowls. Your office snack drawers. Your post-workout cravings.",JX(30),60,440,640,RED,42)
block(d,"Thousands of orders later, we're still excited about every single one.",JB(28),60,y+14,640,RED,38)
for n,h,r,cx,cy,k in [('millet-muesli-clean.png',400,-6,190,1050,'b'),('milchocs-clean.png',410,5,500,1060,'b'),('milbites.png',400,-4,810,1070,'b')]:
    putc(s,sticker(J[n],h=h,rot=r),cx,cy)
putc(s,sticker(bars['almond'],w=300,rot=-8,ol=9),930,780)
save(s,'08-customers')
# ===== 9 promise =====
s=bgM('silk',seed=0.2,corners=((1,1),(0,0)),rad=0.7);d=ImageDraw.Draw(s);pass
head(d,[("A LOT CHANGED IN 2026.",CREAM),("ONE THING DIDN'T.",GOLD)],AN(70),60,190,80)
band(s,'NO ADDED SUGAR.',AN(138),W/2-10,470,-2,CREAM,MAR,padx=30,pady=6)
head(d,[('NO PALM OIL.',CREAM)],AN(138),0,590,0,center=W/2+20)
band(s,'NO COMPROMISE',AN(138),W/2+10,860,2,GOLD,DMAR,padx=30,pady=6)
head(d,[('ON TASTE.',CREAM)],AN(138),0,960,0,center=W/2-10)
d.text((60,1215),"And we're taking that promise into 2027.",font=JB(32),fill=CREAM)
save(s,'09-promise')
# ===== 10 x =====
s=bgC('silk',seed=0.6,corners=((0,0),(1,0.3),(0.5,1)),rad=0.6);d=ImageDraw.Draw(s);addlogo(s,x=W-60-140)
head(d,[('THANK YOU FOR',RED),('BELIEVING IN',RED),('OUR REBELLION.',MAR)],AN(122),60,330,134)
y=block(d,"For every order, every review, every recommendation and every bite. We're just getting started.",JB(34),60,780,860,RED,48)
d.text((60,y+30),'With love,',font=JB(34),fill=RED);d.text((60,y+78),'Team Notta Sin',font=JX(48),fill=MAR)
save(s,'10-thankyou')
