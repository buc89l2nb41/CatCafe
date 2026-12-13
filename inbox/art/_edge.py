from PIL import Image
import os
REF=r"D:\Claude\CatCafe\inbox\art\ref"
def edge_colors(path, limit=12):
    im=Image.open(path).convert("RGBA")
    w,h=im.size; p=im.load(); cols={}
    for y in range(h):
        for x in range(w):
            r,g,b,a=p[x,y]
            if a==0: continue
            hit=False
            for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
                if nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0:
                    hit=True; break
            if not hit: continue
            key=(r//8*8,g//8*8,b//8*8)
            cols[key]=cols.get(key,0)+1
    top=sorted(cols.items(), key=lambda kv: -kv[1])[:limit]
    print(os.path.basename(path), im.size, "edge_buckets", len(cols))
    for k,v in top: print(" ", k, v)
for name in ("ref_scene.png","ref_cat.png","ref_furniture.png"):
    edge_colors(os.path.join(REF,name))