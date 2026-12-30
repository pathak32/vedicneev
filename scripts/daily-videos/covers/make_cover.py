# Makes a daily video's cover (1080 x 1920 JPEG) in one of the three styles
# Hitesh approved on Dec 30, 2026. Every cover hides the answer, so people
# watch to find it. Key text stays between y=420 and y=1600: LinkedIn covers
# the top 20% and bottom 15%, and Instagram's feed shows the centre square.
#
# Styles rotate A, B, C, A, ... from video 3 (W03 = A, W04 = B, W05 = C).
#   A  yellow burst, tilted hook, big problem, answer boxes, "Answer 3 second mein!"
#   B  dark purple + neon, two-line hook, big problem, "= ???", shocked face, 2 tags
#   C  red/orange split, two-line parent hook, big problem, pill, answer boxes, CTA
#
# Usage: python3 scripts/daily-videos/covers/make_cover.py <spec.json> <out.jpg>
# spec.json, every field optional except style and big:
#   {"style":"A","big":"97 × 96","hook":"Calculator se bhi tez?","boxes":4,
#    "tag":"Answer 3 second mein!","cta":"Pura video dekho"}
#   {"style":"B","hook":"Ye trick sab","hook2":"NAHI jaante!","big":"97 × 96",
#    "mid":"= ???","tag":"3 second","tag2":"challenge!"}
#   {"style":"C","hook":"Kya aapka baccha","hook2":"ye kar sakta hai?","big":"97 × 96",
#    "pill":"Sirf 3 sec","boxes":4,"cta":"Trick dekh ke shock ho jaoge"}
# For a video with no sum (exam calm, parenting), put the question in "big"
# (e.g. "Exam se darr?"); it shrinks to fit. Set "boxes": 0 to drop the boxes.
# No claim on a cover that a source can't back (no "school nahi sikhata").
# Needs Pillow and the Inter fonts (fonts-inter).
import sys, json, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=1080,1920
FX='/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
F=lambda p,s: ImageFont.truetype(p,s)
YEL=(255,214,0); ORG=(255,122,0); RED=(226,30,40); BLK=(16,16,22); WHITE=(255,255,255); NAVY=(22,40,110); PINK=(255,60,120); CYAN=(0,200,255)
SITE='vedicmindai.in'

def fit(d,s,size,maxw=960,stroke=0):
    # Largest font up to `size` whose text fits `maxw` pixels.
    while size>40 and d.textlength(s,font=F(FX,size))+2*stroke>maxw: size-=4
    return F(FX,size)

def burst(d,cx,cy,c1,c2,n=36):
    for i in range(n):
        a0=2*math.pi*i/n; a1=2*math.pi*(i+0.5)/n; R=2400
        d.polygon([(cx,cy),(cx+R*math.cos(a0),cy+R*math.sin(a0)),(cx+R*math.cos(a1),cy+R*math.sin(a1))],fill=c1 if i%2 else c2)

def ctext(d,y,s,f,fill,stroke=0,sf=BLK,x=None):
    w=d.textlength(s,font=f); d.text((x if x is not None else (W-w)/2,y),s,font=f,fill=fill,stroke_width=stroke,stroke_fill=sf); return w

def tilted(img,s,f,fill,bg,angle,center,stroke=0,pad=(40,22)):
    tmp=Image.new('RGBA',(10,10)); dd=ImageDraw.Draw(tmp)
    l,t,r,b=dd.textbbox((0,0),s,font=f,stroke_width=stroke); w,h=r-l,b-t
    lay=Image.new('RGBA',(w+2*pad[0],h+2*pad[1]),(0,0,0,0)); d=ImageDraw.Draw(lay)
    if bg: d.rounded_rectangle((0,0,lay.width-1,lay.height-1),26,fill=bg)
    d.text((pad[0]-l,pad[1]-t),s,font=f,fill=fill,stroke_width=stroke,stroke_fill=BLK)
    lay=lay.rotate(angle,expand=True,resample=Image.BICUBIC)
    img.paste(lay,(int(center[0]-lay.width/2),int(center[1]-lay.height/2)),lay)

def qboxes(d,y,n,size,gap,fill,qcol):
    tot=n*size+(n-1)*gap; x=(W-tot)/2; f=F(FX,int(size*0.8))
    for i in range(n):
        x0=x+i*(size+gap); d.rounded_rectangle((x0,y,x0+size,y+size),24,fill=fill,outline=BLK,width=8)
        w=d.textlength('?',font=f); d.text((x0+(size-w)/2,y+size*0.06),'?',font=f,fill=qcol)

def face(d,cx,cy,r):   # surprised cartoon face, original drawing
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(255,205,150),outline=BLK,width=10)
    d.pieslice((cx-r-6,cy-r-26,cx+r+6,cy+r*0.15),180,360,fill=(40,30,30))           # hair
    for ex in (-0.38,0.38):
        x=cx+ex*r; d.ellipse((x-r*0.22,cy-r*0.12,x+r*0.22,cy+r*0.32),fill=WHITE,outline=BLK,width=7)
        d.ellipse((x-r*0.09,cy+0.02*r,x+r*0.09,cy+r*0.2),fill=BLK)
        d.arc((x-r*0.25,cy-r*0.42,x+r*0.25,cy-r*0.12),200,340,fill=BLK,width=9)   # raised brows
    d.ellipse((cx-r*0.17,cy+r*0.45,cx+r*0.17,cy+r*0.8),fill=(120,20,30),outline=BLK,width=7)  # "O" mouth
    for s in (-1,1):   # shock lines
        for k in range(3):
            a=math.radians(-60+k*25) if s>0 else math.radians(-120-k*25)
            d.line((cx+math.cos(a)*(r+20),cy+math.sin(a)*(r+20),cx+math.cos(a)*(r+80),cy+math.sin(a)*(r+80)),fill=BLK,width=12)

def speed(d,y0,y1,col):
    random.seed(3)
    for _ in range(26):
        y=random.randint(y0,y1); x=random.choice([random.randint(0,180),random.randint(900,1080)]); L=random.randint(80,220)
        d.line((x,y,x+L if x<540 else x-L,y),fill=col,width=random.randint(6,14))


def style_a(s):
    img=Image.new('RGB',(W,H),YEL); d=ImageDraw.Draw(img); burst(d,540,860,YEL,(255,190,0))
    tilted(img,s.get('hook','Calculator se bhi tez?'),fit(d,s.get('hook','Calculator se bhi tez?'),74,880),WHITE,RED,4,(540,500))
    d=ImageDraw.Draw(img); speed(d,620,860,(230,150,0))
    ctext(d,610,s['big'],fit(d,s['big'],250,1000,14),WHITE,stroke=14)
    n=s.get('boxes',4)
    if n: qboxes(d,920,n,min(190,int((1000-(n-1)*26)/n)),26,WHITE,RED)
    tilted(img,s.get('tag','Answer 3 second mein!'),F(FX,70),YEL,BLK,-3,(540,1250))
    d=ImageDraw.Draw(img); ctext(d,1400,s.get('cta','Pura video dekho'),fit(d,s.get('cta','Pura video dekho'),58),BLK)
    ctext(d,1500,SITE,F(FX,60),NAVY)
    return img

def style_b(s):
    img=Image.new('RGB',(W,H),(14,10,40)); d=ImageDraw.Draw(img); burst(d,540,900,(14,10,40),(34,18,80))
    glow=Image.new('L',(W,H),0); ImageDraw.Draw(glow).ellipse((140,560,940,1200),fill=140)
    img.paste((120,40,200),(0,0),glow.filter(ImageFilter.GaussianBlur(110))); d=ImageDraw.Draw(img)
    ctext(d,440,s.get('hook','Ye trick sab'),fit(d,s.get('hook','Ye trick sab'),80),WHITE)
    ctext(d,530,s.get('hook2','NAHI jaante!'),fit(d,s.get('hook2','NAHI jaante!'),100,960,6),YEL,stroke=6)
    ctext(d,690,s['big'],fit(d,s['big'],220,1000,10),CYAN,stroke=10)
    ctext(d,925,s.get('mid','= ???'),fit(d,s.get('mid','= ???'),170,960,8),PINK,stroke=8)
    face(d,300,1260,150)
    tilted(img,s.get('tag','3 second'),fit(d,s.get('tag','3 second'),96,520),BLK,YEL,-6,(720,1200))
    tilted(img,s.get('tag2','challenge!'),fit(d,s.get('tag2','challenge!'),80,520),WHITE,RED,-6,(730,1340))
    d=ImageDraw.Draw(img); ctext(d,1520,SITE,F(FX,60),WHITE)
    return img

def style_c(s):
    img=Image.new('RGB',(W,H),ORG); d=ImageDraw.Draw(img)
    d.polygon([(0,0),(W,0),(W,780),(0,1060)],fill=RED)
    speed(d,600,900,(255,150,110))
    ctext(d,430,s.get('hook','Kya aapka baccha'),fit(d,s.get('hook','Kya aapka baccha'),82),WHITE)
    ctext(d,525,s.get('hook2','ye kar sakta hai?'),fit(d,s.get('hook2','ye kar sakta hai?'),82,960,4),YEL,stroke=4)
    ctext(d,660,s['big'],fit(d,s['big'],250,1000,14),WHITE,stroke=14)
    tilted(img,s.get('pill','Sirf 3 sec'),fit(d,s.get('pill','Sirf 3 sec'),90,800),BLK,YEL,5,(540,1060))
    d=ImageDraw.Draw(img); n=s.get('boxes',4)
    if n: qboxes(d,1190,n,min(170,int((1000-(n-1)*24)/n)),24,BLK,YEL)
    ctext(d,1410,s.get('cta','Trick dekh ke shock ho jaoge'),fit(d,s.get('cta','Trick dekh ke shock ho jaoge'),58),BLK)
    ctext(d,1500,SITE,F(FX,60),WHITE,stroke=4)
    return img

STYLES={'A':style_a,'B':style_b,'C':style_c}

if __name__=='__main__':
    if len(sys.argv)!=3: sys.exit('Usage: make_cover.py <spec.json> <out.jpg>')
    spec=json.load(open(sys.argv[1]))
    if spec.get('style') not in STYLES or not spec.get('big'): sys.exit('spec needs "style" (A, B or C) and "big"')
    STYLES[spec['style']](spec).save(sys.argv[2],'JPEG',quality=90)
    print(f"Cover {spec['style']}: {sys.argv[2]}")
