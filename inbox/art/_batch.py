from PIL import Image
from collections import deque
import os,json
R=r"D:\Claude\CatCafe\inbox\art"
S=r"C:\Users\User\.cursor\projects\D-Claude-MakerHub-data-cursor-shadow-CatCafe-b5bf91ca1e34\assets"
def flood(im,pred):
 im=im.convert("RGBA");w,h=im.size;p=im.load();seen=bytearray(w*h);q=deque()
 def tq(x,y):
  i=y*w+x
  if seen[i]:return
  r,g,b,a=p[x,y]
  if a==0 or not pred(r,g,b):return
  seen[i]=1;q.append((x,y))
 for x in range(w):
  tq(x,0);tq(x,h-1)
 for y in range(h):
  tq(0,y);tq(w-1,y)
 while q:
  x,y=q.popleft();p[x,y]=(0,0,0,0)
  for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
   if 0<=nx<w and 0<=ny<h:tq(nx,ny)
 return im
def pick(im):
 im=im.convert("RGBA");p=im.load();w,h=im.size
 cs=[p[x,y][:3] for x,y in ((2,2),(w-3,2),(2,h-3),(w-3,h-3))]
 ar=sum(c[0] for c in cs)/4;ag=sum(c[1] for c in cs)/4;ab=sum(c[2] for c in cs)/4
 if ag>180 and ar<90 and ab<90:return lambda r,g,b:g>150 and r<110 and b<110 and g>r+50 and g>b+50
 L=(ar+ag+ab)/3
 if L<40:return lambda r,g,b:max(r,g,b)-min(r,g,b)<=14 and (r+g+b)/3<=24
 if L>210:return lambda r,g,b:max(r,g,b)-min(r,g,b)<=12 and (r+g+b)/3>=246
 return lambda r,g,b:max(r,g,b)-min(r,g,b)<=8 and (r+g+b)/3>=168
def peel(im):
 im=im.convert("RGBA");w,h=im.size;p=im.load()
 for _ in range(2):
  k=[]
  for y in range(h):
   for x in range(w):
    r,g,b,a=p[x,y]
    if a==0 or max(r,g,b)-min(r,g,b)>6:continue
    if any(nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0 for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):k.append((x,y))
  if not k:break
  for x,y in k:p[x,y]=(0,0,0,0)
 return im
def rz(im,size):
 im=im.convert("RGBA");w,h=im.size;sp=im.load();o=Image.new("RGBA",(w,h));d=o.load()
 for y in range(h):
  for x in range(w):
   r,g,b,a=sp[x,y];d[x,y]=(0,0,0,0) if a==0 else (r*a//255,g*a//255,b*a//255,a)
 o=o.resize(size,Image.Resampling.LANCZOS);tw,th=size;sp=o.load()
 for y in range(th):
  for x in range(tw):
   r,g,b,a=sp[x,y]
   sp[x,y]=(0,0,0,0) if a<20 else (min(255,r*255//a),min(255,g*255//a),min(255,b*255//a),a)
 return o
def opn(n):
 for e in (".jpg",".png",".jpeg"):
  p=os.path.join(S,n+e)
  if os.path.exists(p):return Image.open(p)
 raise FileNotFoundError(n)
jobs=json.load(open(os.path.join(R,"_jobs.json"),encoding="utf-8"))
for job in jobs:
 try:
  im=opn(job["src"]);m=job["mode"]
  if m!="scene":im=peel(flood(im,pick(im)))
  if m=="scene":im=im.convert("RGB").resize((job["w"],job["h"]),Image.Resampling.LANCZOS).convert("RGBA")
  elif m=="exact":im=rz(im,(job["w"],job["h"]))
  elif m=="box":
   im=im.crop(im.getbbox());side=job["size"];inner=side-16;s=min(inner/im.size[0],inner/im.size[1]);tw,th=max(1,round(im.size[0]*s)),max(1,round(im.size[1]*s));im=rz(im,(tw,th));c=Image.new("RGBA",(side,side),(0,0,0,0));c.paste(im,((side-tw)//2,(side-th)//2),im);im=c
  elif m=="pad":
   im=im.crop(im.getbbox());pd=12;c=Image.new("RGBA",(im.size[0]+pd*2,im.size[1]+pd*2),(0,0,0,0));c.paste(im,(pd,pd),im);im=c
  else:
   im=im.crop(im.getbbox());th=job["h"];tw=max(1,round(im.size[0]*th/im.size[1]));im=rz(im,(tw,th));pd=12;c=Image.new("RGBA",(tw+pd*2,th+pd*2),(0,0,0,0));c.paste(im,(pd,pd),im);im=c
  dest=os.path.join(R,job["dest"].replace("/",os.sep));os.makedirs(os.path.dirname(dest),exist_ok=True);im.save(dest,"PNG");print(job["dest"],im.size[0],im.size[1])
 except Exception as e:print("FAIL",job.get("src"),e)
