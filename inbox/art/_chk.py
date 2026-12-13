from PIL import Image
import os
d=r"D:\Claude\CatCafe\inbox\art\room"
for name in os.listdir(d):
    if not name.endswith(".png"): continue
    im=Image.open(os.path.join(d,name)).convert("RGBA")
    w,h=im.size; p=im.load()
    print(name,w,h,"c0",p[0,0],"c1",p[w-1,0],"mid",p[w//2,h//2])