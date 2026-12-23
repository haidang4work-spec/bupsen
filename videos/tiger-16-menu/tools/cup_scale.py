# 1.0 L cup scale -> 1.8 L cup scale on the open-lid product photo
import numpy as np, sys
from PIL import Image,ImageDraw,ImageFilter,ImageFont
SRC='/tmp/claude-0/s/530995959714/scratchpad/photo3.jpg'
im=Image.open(SRC).convert('RGB'); X0,Y0,K=220,1520,5
c=im.crop((X0,Y0,460,1700)).resize((1200,900),3); a=np.asarray(c).astype(float)
# marks to erase, as polygons in the 5x crop
m=Image.new('L',c.size,0); d=ImageDraw.Draw(m)
for p in ([(318,375),(440,335),(450,370),(405,415),(320,438)],[(355,435),(405,410),(412,485),(368,508)],[(358,540),(385,500),(412,502),(418,590),(360,600)],[(760,345),(850,312),(858,365),(768,395)],[(790,392),(832,380),(838,420),(800,440)],[(496,325),(525,310),(530,335),(503,348)]): d.polygon(p,fill=255)
M=np.asarray(m)>0; o=a.copy(); o[M]=np.nan
# membrane fill at quarter resolution, then feather
k=4; s=np.asarray(c.resize((300,225),1)).astype(float); mk=np.asarray(m.resize((300,225),0).filter(ImageFilter.MaxFilter(3)))>0; f=s.copy(); f[mk]=s[~mk].mean(0)
for _ in range(1500):
    n=(np.roll(f,1,0)+np.roll(f,-1,0)+np.roll(f,1,1)+np.roll(f,-1,1))/4; f[mk]=n[mk]
F=Image.fromarray(f.clip(0,255).astype('uint8')).resize((1200,900),3); c.paste(F,(0,0),m.filter(ImageFilter.GaussianBlur(3)))
import glob
font=[p for p in glob.glob('/usr/share/fonts/**/*',recursive=True) if 'DejaVuSans.ttf' in p or 'LiberationSans-Regular' in p][0]
def label(t,size,cx,cy,col,shear=-.33,squeeze=.82,bl=2.6):
    L=Image.new('L',(300,300),0); ImageDraw.Draw(L).text((150,150),t,fill=255,font=ImageFont.truetype(font,size),anchor='mm')
    # output->input: x squeezed, baseline climbing to the right
    L=L.transform((300,300),Image.AFFINE,(1/squeeze,0,150-150/squeeze,-shear/squeeze*squeeze,1,150*shear),3).filter(ImageFilter.GaussianBlur(bl))
    L=L.point(lambda v:int(v*.9)); c.paste(Image.new('RGB',(300,300),col),(cx-150,cy-150),L)
label('10',66,388,456,(196,190,176)); label('8',66,390,548,(200,194,180)); label('6',50,808,352,(178,170,154))
out=c.resize((240,180),1); full=im.copy(); full.paste(out,(X0,Y0)); full.save('assets/table.jpg',quality=95)
v=full.crop((220,1520,460,1700)).resize((1200,900),3); w=full.crop((60,1350,960,2025)).resize((1200,900),3); s=Image.new('RGB',(1200,1800)); s.paste(v,(0,0)); s.paste(w,(0,900)); s.save('/tmp/claude-0/s/530995959714/scratchpad/c.png')
