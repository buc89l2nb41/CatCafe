from PIL import Image
import os
D=r"D:\Claude\CatCafe\inbox\art\cat"
def ink(im):
 im=im.convert("RGBA");p=im.load();w,h=im.size
 for y in range(h):
  for x in range(w):
   r,g,b,a=p[x,y]
   if a<20:continue
   lum=(r+g+b)/3;rng=max(r,g,b)-min(r,g,b)
   if lum<110 and rng<60:p[x,y]=(0,0,0,255)
   else:p[x,y]=(0,0,0,0)
 return im
def face(im):
 im=im.convert("RGBA");p=im.load();w,h=im.size
 keep=[[0]*w for _ in range(h)]
 for y in range(h):
  for x in range(w):
   r,g,b,a=p[x,y]
   if a<20:continue
   lum=(r+g+b)/3;rng=max(r,g,b)-min(r,g,b)
   pink=r>200 and r-g>50 and r-b>35 and g<185
   if lum<65 or pink:keep[y][x]=1
 extra=[]
 for y in range(h):
  for x in range(w):
   if keep[y][x]:continue
   r,g,b,a=p[x,y]
   if a<20:continue
   lum=(r+g+b)/3;rng=max(r,g,b)-min(r,g,b)
   if lum>220 and rng<22 and any(0<=x+dx<w and 0<=y+dy<h and keep[y+dy][x+dx] for dx in (-2,-1,0,1,2) for dy in (-2,-1,0,1,2) if dx or dy):extra.append((x,y))
 for x,y in extra:keep[y][x]=1
 for y in range(h):
  for x in range(w):
   if not keep[y][x]:p[x,y]=(0,0,0,0)
 return im
pats=("tabby","tuxedo","spots","patch","point","socks")
for fn in os.listdir(D):
 if not fn.endswith(".png") or "body" in fn or fn.startswith("costume"):continue
 path=os.path.join(D,fn);im=Image.open(path)
 im=face(im) if "face" in fn else ink(im) if any(k in fn for k in pats) else None
 if im is None:continue
 im.save(path);n=sum(1 for c in im.get_flattened_data() if c[3]>=20)
 print(fn,n)
