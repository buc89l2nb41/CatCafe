import json,os
from PIL import Image
R=r"D:\Claude\CatCafe\inbox\art"
counts={}
for folder in "ref room cat people furniture wall icon scene".split():
 fs=[f for f in os.listdir(os.path.join(R,folder)) if f.endswith(".png") and not f.startswith("_")]
 counts[folder]=len(fs)
 print(folder,len(fs))
man=json.load(open(os.path.join(R,"manifest.json"),encoding="utf-8"))
have=set(it["file"].replace("\\","/") for it in man["items"])
lic=man["items"][0]["license"]
added=0
for folder in "cat people furniture wall icon scene".split():
 for fn in sorted(os.listdir(os.path.join(R,folder))):
  if not fn.endswith(".png") or fn.startswith("_"):continue
  rel=folder+"/"+fn
  if rel in have:continue
  im=Image.open(os.path.join(R,rel))
  bg="opaque" if folder=="scene" and fn!="truck.png" else "transparent"
  ref="ref/ref_cat_v2.png" if folder=="cat" else ("ref/ref_furniture_v2.png" if folder in ("furniture","wall") else "")
  note="art-prompts.md line for this file. White or green backdrop removed."
  if folder=="cat" and "body" not in fn and not fn.startswith("costume") and "face" not in fn:note="Black pattern marks only. Same canvas as the body, alignment is approximate."
  if "face" in fn:note="Kept eyes, nose, mouth, blush."
  if folder=="scene" and fn!="truck.png":note="Storybook image fit to the spec size."
  man["items"].append({"file":rel,"for":fn[:-4],"size":[im.size[0],im.size[1]],"frames":(4 if "_x4" in fn else 1),"bg":bg,"tool":"Cursor GenerateImage","prompt":"Common style sentence plus the art-prompts.md sentence for this file.","seed":None,"ref":ref,"license":lic,"note":note})
  added+=1
json.dump(man,open(os.path.join(R,"manifest.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=2)
print("added",added,"total",len(man["items"]))
