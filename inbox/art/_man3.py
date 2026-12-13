import json
p=r"D:\Claude\CatCafe\inbox\art\manifest.json"
data=json.load(open(p,encoding="utf-8"))
lic=data["items"][0]["license"]
rows=[("snack_cart_half",[786,940],"half empty"),("snack_cart_empty",[1020,956],"empty shelves"),("snack_cart_old",[1027,964],"treats look stale and gray"),("grass_pot_sprout",[1027,1028],"tiny green sprouts"),("grass_pot_grown",[1028,1027],"lush tall cat grass")]
have={it["file"] for it in data["items"]}
for name,size,bit in rows:
    f="furniture/"+name+".png"
    if f in have: continue
    data["items"].append({"file":f,"for":name,"size":size,"frames":1,"bg":"transparent","tool":"Cursor GenerateImage","prompt":"Same style as the reference furniture. "+bit,"seed":None,"ref":"ref/ref_furniture_v2.png","license":lic,"note":"기본 가구를 참고해 상태만 바꿈."})
f=open(p,"w",encoding="utf-8")
json.dump(data,f,ensure_ascii=False,indent=2); f.write("\n"); f.close(); print(len(data["items"]))