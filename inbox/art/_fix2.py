from PIL import Image
import os
path=r"D:\Claude\CatCafe\inbox\art\ref\ref_scene_v2.png"
im=Image.open(path).convert("RGBA")
w,h=im.size; p=im.load()
def lum(c): return (c[0]+c[1]+c[2])/3.0
def edge(x,y):
    for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
        if nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0: return True
    return False
n=0
for _ in range(10):
    kill=[]
    for y in range(h):
        for x in range(w):
            c=p[x,y]
            if c[3]==0 or not edge(x,y): continue
            if c[3]<220:
                kill.append((x,y)); continue
            if lum(c)<190: continue
            nbrs=[p[nx,ny] for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)) if 0<=nx<w and 0<=ny<h and p[nx,ny][3]>200]
            if not nbrs: continue
            if lum(c)-lum(min(nbrs,key=lum))>=16: kill.append((x,y))
    if not kill: break
    for x,y in kill: p[x,y]=(0,0,0,0)
    n+=len(kill)
im.save(path,"PNG")
print("removed", n)
light=0
for y in range(h):
    for x in range(w):
        c=p[x,y]
        if c[3] and edge(x,y) and lum(c)>185: light+=1
print("light_edge_left", light)
c=im.crop((470,120,620,180)).resize((750,300), Image.NEAREST)
bg=Image.new("RGBA", c.size, (20,20,20,255)); bg.alpha_composite(c)
bg.convert("RGB").save(r"D:\Claude\CatCafe\inbox\art\_zoom_top.png","PNG")