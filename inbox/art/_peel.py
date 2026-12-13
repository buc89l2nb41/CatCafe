from PIL import Image
import os
REF=r"D:\Claude\CatCafe\inbox\art\ref"
def peel(im, rng=6):
    im=im.convert("RGBA")
    w,h=im.size; p=im.load(); total=0
    while True:
        kill=[]
        for y in range(h):
            for x in range(w):
                r,g,b,a=p[x,y]
                if a==0 or max(r,g,b)-min(r,g,b)>rng: continue
                if any(nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0 for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):
                    kill.append((x,y))
        if not kill: break
        for x,y in kill:
            p[x,y]=(0,0,0,0)
        total+=len(kill)
        if total>200000: break
    return im,total
for name in ("ref_scene.png","ref_cat.png","ref_furniture.png"):
    src=os.path.join(REF,name)
    im,n=peel(Image.open(src),6)
    out=os.path.join(REF,name.replace(".png","_v2.png"))
    im.save(out,"PNG")
    print(name, "removed", n, "->", os.path.basename(out), im.size, im.mode)