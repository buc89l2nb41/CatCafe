from PIL import Image
im=Image.open(r"D:\Claude\CatCafe\inbox\art\ref\ref_scene_v2.png").convert("RGBA")
w,h=im.size; p=im.load(); light=0; semi=0; total=0; samples=[]
for y in range(h):
    for x in range(w):
        c=p[x,y]
        if c[3]==0: continue
        edge=False
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0:
                edge=True; break
        if not edge: continue
        total+=1
        L=(c[0]+c[1]+c[2])/3
        if c[3]<250: semi+=1
        if L>170:
            light+=1
            if len(samples)<15: samples.append((x,y,c))
print("edge", total, "semi", semi, "light", light)
for s in samples: print(s)