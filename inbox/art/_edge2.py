from PIL import Image
im=Image.open(r"D:\Claude\CatCafe\inbox\art\ref\ref_scene_v2.png").convert("RGBA")
w,h=im.size; p=im.load(); cols={}
for y in range(h):
    for x in range(w):
        r,g,b,a=p[x,y]
        if a==0: continue
        if any(nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0 for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):
            key=(r,g,b,max(r,g,b)-min(r,g,b))
            cols[key]=cols.get(key,0)+1
top=sorted(cols.items(), key=lambda kv:-kv[1])[:25]
print("edge_kinds", len(cols))
for k,v in top: print(v, k)