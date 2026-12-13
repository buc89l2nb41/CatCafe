import json
root=r"D:\Claude\CatCafe\inbox\art"
data=json.load(open(root+"\\manifest.json",encoding="utf-8"))
sizes=json.load(open(root+"\\_fsizes.json",encoding="utf-8"))
S="Cute cozy hand-drawn game sprite, soft rounded shapes, thin warm-brown outlines (#4a3a33), gentle flat shading with one soft highlight, warm paper-like palette: terracotta #e07a5f, sage green #81b29a, butter yellow #f2cc8f, cream #fffaf2, ink brown #4a3a33. Isometric 2:1 view, camera looking from the front, objects facing front-left, light from the top-left. Clean silhouette, no text, no watermark, no shadow on the ground, transparent background, centered, full object visible. One isometric furniture sprite standing on one floor tile (256x128 diamond base), "
bits={"counter_wood":"small wooden cafe counter with a cash box and a tiny bell.","table_round":"round low wooden tea table with teapot and two cups.","chair":"small round wooden stool with a cushion.","snack_cart":"small wooden snack cart with two shelves of cat treats in jars.","sofa_one":"small terracotta armchair with a plump cushion.","grass_pot":"terracotta pot with soil.","plant":"monstera plant in a white pot."}
lic=data["items"][0]["license"]
have={it["file"] for it in data["items"]}
for name,bit in bits.items():
    f="furniture/"+name+".png"
    if f in have: continue
    data["items"].append({"file":f,"for":name,"size":sizes[name],"frames":1,"bg":"transparent","tool":"Cursor GenerateImage","prompt":S+bit,"seed":None,"ref":"ref/ref_furniture_v2.png","license":lic,"note":"처음 카페 가구. 상태 그림은 아직 없음. 발밑은 사각 타일에 가깝다."})
f=open(root+"\\manifest.json","w",encoding="utf-8")
json.dump(data,f,ensure_ascii=False,indent=2); f.write("\n"); f.close(); print(len(data["items"]))