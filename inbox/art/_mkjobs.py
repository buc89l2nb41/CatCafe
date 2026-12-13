import json,os
from PIL import Image
R=r"D:\Claude\CatCafe\inbox\art"
jobs=[]
def add(src,dest,mode,w=0,h=0):
 j={"src":src,"dest":dest,"mode":mode}
 if w:j["w"]=w;j["h"]=h
 jobs.append(j)
for n in "stray_bowl_full stray_bowl_dirty truck_sign lamp_on".split():add(n,"furniture/"+n+".png","pad")
add("op_flyer","scene/op_flyer.png","scene",720,900)
add("guide_front","scene/guide_front.png","scene",1600,1000)
add("hunt_roof","scene/hunt_roof.png","scene",1080,1080)
add("hunt_river","scene/hunt_river.png","scene",1080,1080)
json.dump(jobs,open(os.path.join(R,"_jobs.json"),"w",encoding="utf-8"))
print("jobs",len(jobs))
