import json
p=r"D:\Claude\CatCafe\inbox\art\manifest.json"
data=json.load(open(p,encoding="utf-8"))
S="Cute cozy hand-drawn game sprite, soft rounded shapes, thin warm-brown outlines (#4a3a33), gentle flat shading with one soft highlight, warm paper-like palette: terracotta #e07a5f, sage green #81b29a, butter yellow #f2cc8f, cream #fffaf2, ink brown #4a3a33. Isometric 2:1 view, camera looking from the front, objects facing front-left, light from the top-left. Chibi proportions, small blush on characters. Clean silhouette, no text, no watermark, no shadow on the ground, transparent background, centered, full object visible. "
lic=data["items"][0]["license"]
rows=[
("room/floor_wood.png","floor_wood",[256,128],S+"One isometric diamond floor tile, warm honey-brown wooden planks, seamless edges so tiles connect, exactly 256x128 diamond. FLAT top face only, no side thickness."),
("room/floor_wood_alt.png","floor_wood_alt",[256,128],S+"One isometric diamond floor tile, slightly lighter wood grain variant, same shape."),
("room/wall_left.png","wall_left",[256,448],S+"One isometric back-left wall segment, cream striped wallpaper, wooden baseboard and thin wooden top trim, seamless left and right edges, width of one floor tile."),
("room/wall_right.png","wall_right",[256,448],S+"One isometric back-right wall segment, cream striped wallpaper, wooden baseboard and thin wooden top trim, seamless left and right edges, width of one floor tile."),
("room/door_closed.png","door_closed",[884,1172],S+"A rounded-top wooden cafe door on an isometric left wall, small fish-shaped window, brass handle, closed."),
("room/door_open.png","door_open",[886,1174],S+"A rounded-top wooden cafe door on an isometric left wall, small fish-shaped window, brass handle, swung open inward, warm light from outside."),
("room/window_day.png","window_day",[884,1172],S+"A wooden-framed cafe window on an isometric right wall, small cream curtains, blue daytime sky outside."),
("room/window_night.png","window_night",[884,1172],S+"A wooden-framed cafe window on an isometric right wall, small cream curtains, dark night outside, warm yellow light on the frame."),
("room/sign_board.png","sign_board",[433,834],S+"A blank dark-wood signboard hanging on an isometric left wall, small cat-ear shapes on the top corners, no text."),
("room/room_edge.png","room_edge",[256,163],S+"Isometric floor slab front edge, thick wooden border, one tile wide.")
]
have={it["file"] for it in data["items"]}
for f,name,size,prompt in rows:
    if f in have: continue
    data["items"].append({"file":f,"for":name,"size":size,"frames":1,"bg":"transparent","tool":"Cursor GenerateImage","prompt":prompt,"seed":None,"ref":"ref/ref_scene_v2.png","license":lic,"note":"v2 그림체를 참고로 그림. 흰 배경 또는 검은 배경을 투명으로 지움."})
f=open(p,"w",encoding="utf-8")
json.dump(data,f,ensure_ascii=False,indent=2); f.write("\n"); f.close(); print(len(data["items"]))