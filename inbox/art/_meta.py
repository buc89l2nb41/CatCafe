import json
p=r"D:\Claude\CatCafe\inbox\art\manifest.json"
data=json.load(open(p,encoding="utf-8"))
notes={"ref_scene":"처음 그림의 흰 테(바둑판 잔여와 반투명 밝은 가장자리)만 지움. 그림은 다시 그리지 않음.","ref_cat":"처음 그림의 밝은 가장자리만 지움. 그림은 다시 그리지 않음.","ref_furniture":"처음 그림의 밝은 가장자리만 지움. 그림은 다시 그리지 않음."}
sizes={"ref_scene":[1600,1200],"ref_cat":[601,779],"ref_furniture":[882,709]}
have={it["file"] for it in data["items"]}
for it in list(data["items"]):
    key=it["for"]
    if key not in notes: continue
    fn="ref/"+key+"_v2.png"
    if fn in have: continue
    row=dict(it)
    row["file"]=fn
    row["size"]=sizes[key]
    row["ref"]=it["file"]
    row["note"]=notes[key]
    data["items"].append(row)
f=open(p,"w",encoding="utf-8")
json.dump(data,f,ensure_ascii=False,indent=2)
f.write("\n")
f.close()
print(len(data["items"]))