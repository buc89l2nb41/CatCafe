from PIL import Image
import os
im=Image.open(r"D:\Claude\CatCafe\inbox\art\ref\ref_scene_v2.png").convert("RGBA")
def zoom(box, name):
    c=im.crop(box).resize(((box[2]-box[0])*4,(box[3]-box[1])*4), Image.NEAREST)
    bg=Image.new("RGBA", c.size, (20,20,20,255)); bg.alpha_composite(c)
    bg.convert("RGB").save(os.path.join(r"D:\Claude\CatCafe\inbox\art", name), "PNG")
zoom((760,1000,980,1160), "_zoom_front.png")
zoom((180,200,340,360), "_zoom_left.png")