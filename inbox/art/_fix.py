from PIL import Image
import os
REF=r"D:\Claude\CatCafe\inbox\art\ref"
def lum(c):
    return (c[0]+c[1]+c[2])/3.0
def touches(p,x,y,w,h):
    nbr=[]
    edge=False
    for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
        if nx<0 or ny<0 or nx>=w or ny>=h or p[nx,ny][3]==0:
            edge=True
        elif p[nx,ny][3]>200:
            nbr.append(p[nx,ny])
    return edge,nbr
def clean(im):
    im=im.convert("RGBA"); w,h=im.size; p=im.load(); n=0
    for y in range(h):
        for x in range(w):
            if 0<p[x,y][3]<32:
                p[x,y]=(0,0,0,0); n+=1
    while True:
        kill=[]
        for y in range(h):
            for x in range(w):
                c=p[x,y]
                if c[3]==0 or max(c[0],c[1],c[2])-min(c[0],c[1],c[2])>8: continue
                edge,nbr=touches(p,x,y,w,h)
                if edge: kill.append((x,y))
        if not kill: break
        for x,y in kill:
            p[x,y]=(0,0,0,0)
        n+=len(kill)
    for _ in range(3):
        kill=[]
        for y in range(h):
            for x in range(w):
                c=p[x,y]
                if c[3]==0: continue
                edge,nbr=touches(p,x,y,w,h)
                if not edge: continue
                if c[3]<200 and lum(c)>180:
                    kill.append((x,y)); continue
                if not nbr or lum(c)<198: continue
                if lum(c)-lum(min(nbr,key=lum))>=32:
                    kill.append((x,y))
        if not kill: break
        for x,y in kill:
            p[x,y]=(0,0,0,0)
        n+=len(kill)
    for y in range(h):
        for x in range(w):
            c=p[x,y]
            if c[3]>200 and c[3]<255:
                p[x,y]=(c[0],c[1],c[2],255)
    return im,n
for name in ("ref_scene.png","ref_cat.png","ref_furniture.png"):
    im,n=clean(Image.open(os.path.join(REF,name)))
    out=os.path.join(REF,name.replace(".png","_v2.png"))
    im.save(out,"PNG")
    print(name,"removed",n)
def probe(path,xs):
    im=Image.open(path).convert("RGBA"); w,h=im.size; p=im.load(); print(os.path.basename(path))
    for x in xs:
        ys=[i for i in range(h) if p[x,i][3]>0]
        if not ys: continue
        y=ys[0]
        print(" x",x,"y",y,"0",p[x,y],"1",p[x,min(h-1,y+1)],"2",p[x,min(h-1,y+2)])
probe(os.path.join(REF,"ref_scene_v2.png"),(500,800,1100))
probe(os.path.join(REF,"ref_cat_v2.png"),(200,300,400))
probe(os.path.join(REF,"ref_furniture_v2.png"),(200,440,600))