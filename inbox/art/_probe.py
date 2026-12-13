from PIL import Image
def probe(path, xs):
    im=Image.open(path).convert("RGBA"); w,h=im.size; p=im.load()
    print(path.split("\\")[-1])
    for x in xs:
        y=next(i for i in range(h) if p[x,i][3]>0)
        print(" x", x, "y", y, "out", p[x,y], "in", p[x,min(h-1,y+1)], "in2", p[x,min(h-1,y+2)])
probe(r"D:\Claude\CatCafe\inbox\art\ref\ref_cat.png", (200,300,400))
probe(r"D:\Claude\CatCafe\inbox\art\ref\ref_furniture.png", (200,440,600))
probe(r"D:\Claude\CatCafe\inbox\art\ref\ref_scene.png", (500,800,1100))