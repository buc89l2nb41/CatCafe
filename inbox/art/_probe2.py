from PIL import Image
import os
base=r"D:\Claude\CatCafe\inbox\art\cat"
files="cat_sit_body.png cat_sit_face.png cat_sit_tabby.png cat_sit_tuxedo.png cat_loaf_face.png cat_loaf_body.png cat_walk_body_x4.png".split()
for f in files:
 im=Image.open(os.path.join(base,f)).convert("RGBA")
 op=[c for c in im.getdata() if c[3]>=20]
 n=max(len(op),1)
 dark=sum(1 for c in op if c[0]+c[1]+c[2]<140)
 white=sum(1 for c in op if min(c[:3])>235)
 print(f, im.size, len(op), (sum(c[0] for c in op)//n, sum(c[1] for c in op)//n, sum(c[2] for c in op)//n), "dark", dark, "white", white)
