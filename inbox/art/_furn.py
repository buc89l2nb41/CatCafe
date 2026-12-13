from PIL import Image
from collections import deque
import os,json
SRC=r"C:\Users\User\.cursor\projects\D-Claude-MakerHub-data-cursor-shadow-CatCafe-b5bf91ca1e34\assets"
OUT=r"D:\Claude\CatCafe\inbox\art\furniture"
os.makedirs(OUT,exist_ok=True)
def lum(c): return (c[0]+c[1]+c[2])/3.0
def flood(im,pred):
    im=im.convert("RGBA"); w,h=im.size; p=im.load(); seen=bytearray(w*h); q=deque()
    def tq(x,y):
        i=y*w+x
        if seen[i]: return
        r,g,b,a=p[x,y]
        if not pred(r,g,b): return
        seen[i]=1; q.append((x,y))
    for x in range(w):
        tq(x,0); tq(x,h-1)
    for y in range(h):
        tq(0,y); tq(w-1,y)
    while q:
        x,y=q.popleft(); p[x,y]=(0,0,0,0)
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=nx<w and 0<=ny<h: tq(nx,ny)
    return im
def pick(im):
    im=im.convert("RGBA"); p=im.load(); w,h=im.size
    L=sum(lum(p[x,y]) for x,y in ((2,2),(w-3,2),(2,h-3),(w-3,h-3)))/4.0
    if L<40: return lambda r,g,b: max(r,g,b)-min(r,g,b)<=14 and (r+g+b)/3.0<=24
    if L>210: return lambda r,g,b: max(r,g,b)-min(r,g,b)<=12 and (r+g+b)/3.0>=246
    return lambda r,g,b: max(r,g,b)-min(r,g,b)<=8 and (r+g+b)/3.0>=168
names=["counter_wood","table_round","chair","snack_cart","sofa_one","grass_pot","plant"]
sizes={}
for name in names:
    im=flood(Image.open(os.path.join(SRC,name+".jpg")), pick(Image.open(os.path.join(SRC,name+".jpg"))))
    b=im.getbbox(); im=im.crop(b); pad=12
    o=Image.new("RGBA",(im.size[0]+pad*2,im.size[1]+pad*2),(0,0,0,0)); o.paste(im,(pad,pad))
    o.save(os.path.join(OUT,name+".png"),"PNG"); sizes[name]=[o.size[0],o.size[1]]; print(name,o.size,o.getpixel((0,0)))
p=r"D:\Claude\CatCafe\inbox\art\_fsizes.json"
json.dump(sizes,open(p,"w",encoding="utf-8"))