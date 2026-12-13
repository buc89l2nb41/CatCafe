# 그림 기록

확인 화면: http://localhost:8787/
바둑판은 투명 배경입니다. 새로고침하면 전체가 보입니다. 게임 화면은 아직 코드로 그린 도형입니다.

## 1. 그린 것

- 기준 그림 6장 (ref/)
- 방 10장 (room/)
- 고양이 66장 (cat/): 자세 6, 새끼, 코스튬 3. 몸, 무늬 6, 얼굴 2.
- 사람 32장 (people/)
- 가구 46장 (furniture/)
- 벽 장식 4장 (wall/)
- 아이콘 38장 (icon/)
- 장면 9장 (scene/)

## 2. 못 그린 것

- 없습니다. 방부터 장면까지 표의 파일 이름은 모두 있습니다.

## 3. 그림체, 크기가 문서와 다른 것

- 고양이 몸 캔버스는 176, 새끼는 144, 걷기와 달리기는 320x180 한 줄 4칸입니다.
- 무늬는 검은 자국만 남겼습니다. 캔버스 크기는 몸과 같지만 위치가 픽셀까지 같지는 않습니다. 앉은 얼룩(cat_sit_patch)은 검은 면이 넓습니다.
- 얼굴은 눈, 코, 입, 볼터치를 남겼습니다.
- 사람 서기 높이는 약 200, 손님 겹침용 캔버스는 220, 흉상은 512입니다.
- 새 가구는 처음 가구처럼 큰 오려낸 그림입니다. 문서의 4배 픽셀 높이보다 큽니다.
- 아이콘은 128입니다. 장면은 표의 크기로 맞춰습니다.
- 마루는 256x128이지만 옆면이 조금 있습니다. 열린 문에 랜턴이 있습니다.

## 4. 사람이 확인해야 할 것

- http://localhost:8787/ 에서 고양이 몸 위에 무늬와 얼굴이 겹치는지
- 가구를 나란히 놓았을 때 크기
- 장면에 글자가 없는지

## 2차·3차 끝

1차 파일은 지우거나 덮어쓰지 않았습니다. 이미 있는 이름에는 _v2 를 붙였습니다. 크기 숫자는 manifest.json 에 있습니다.

### 2차 가구 46장

바닥판, 타일, 러그, 바닥 그림자 없이 다시 그렸습니다. 찻주전자처럼 소품이 있어도 가구 본체가 그림 아래 가운데에 닿습니다.

bed_basket_dirty, bed_basket, catbox, chair, counter_wood, dryer_bamboo_on, dryer_bamboo, giftbox_2, giftbox_3, giftbox, grass_pot_grown, grass_pot_sprout, grass_pot, kitten_cushion, lamp_on, lamp, landmark_well_ready, landmark_well, mobile, mouse_toy, oven_brick2_on, oven_brick2, oven_brick_on, oven_brick, plant, quiz_box, radio, shelf, snack_cart2_empty, snack_cart2_half, snack_cart2_old, snack_cart2, snack_cart_empty, snack_cart_half, snack_cart_old, snack_cart, sofa_one, stray_bowl_dirty, stray_bowl_full, stray_bowl, table_round2, table_round, tank, tower_basic, truck_sign, wheel.

파일은 furniture/이름_v2.png 입니다.

못 그린 가구: 없습니다.

다르게 된 점:
- 크기는 1차와 같이 문서의 4배 높이보다 큽니다.
- 캣타워 맨 아래 둥근 단과 화덕 돌바닥은 가구 본체입니다.
- quiz_box 꼬리표에는 글자를 넣지 않았습니다.
- mouse_toy 는 회색 몸이라 배경을 따로 지웠고, 캔버스가 1024x1024 로 큽니다.
- chair 는 발이 벌어져 가로가 1553 입니다. 바닥판은 아닙니다.

### 3차 끝

고양이 걷기·달리기. 각 8장(몸, 무늬 6, 얼굴), 가로 4칸. 몸 1280x249(걷기), 1280x250(달리기). 무늬와 얼굴은 몸과 칸 크기가 같습니다.

- cat/cat_walk_body_x4_v2.png, cat_walk_tabby_x4_v2.png, cat_walk_tuxedo_x4_v2.png, cat_walk_spots_x4_v2.png, cat_walk_patch_x4_v2.png, cat_walk_point_x4_v2.png, cat_walk_socks_x4_v2.png, cat_walk_face_x4_v2.png
- cat/cat_run_body_x4_v2.png, cat_run_tabby_x4_v2.png, cat_run_tuxedo_x4_v2.png, cat_run_spots_x4_v2.png, cat_run_patch_x4_v2.png, cat_run_point_x4_v2.png, cat_run_socks_x4_v2.png, cat_run_face_x4_v2.png

손님 앞머리 3장. 얼굴 자리는 투명입니다.

- people/guest_hair_bun_v2.png (394x509)
- people/guest_hair_long_v2.png (465x674)
- people/guest_hair_cap_v2.png (425x429)

새 아이콘 4장, 96x96.

- icon/ic_dex.png, icon/ic_goals.png, icon/ic_build.png, icon/ic_mood.png

못 그린 것:
- 감은 눈(face_closed)은 3차 목록에 없어서 그리지 않았습니다.
- 장면 등 다른 묶음은 그리지 않았습니다.
- ic_dex 는 문서의 펼친 앨범이 아니라, 발바닥이 있는 닫힌 책입니다.

다르게 된 점:
- 걷기달리기 무늬는 생성기가 몸과 같은 자리에 무늬만 놓지 못해, 몸 실루엣 위에 짙은 회색(#202020)으로 맞춰 그렸습니다. 줄무늬는 굵은 띠이고, 턱시도·양말 경계는 직선에 가깝습니다.
- 얼굴은 옆모습 눈 하나, 코, 입, 볼터치입니다.
- 손님 머리는 앞모습입니다. 서 있는 몸 그림과 크기는 같지 않습니다.

## 4차 g1 시험

손님을 직원처럼 한 장으로 그렸습니다. g1 세 장만 저장하고 멈췄습니다.

- people/guest_g1_stand.png (116x224)
- people/guest_g1_walk_x4.png (420x224, 4칸)
- people/guest_g1_sit.png (124x224)

참고는 people/staff_stand.png (120x224), people/staff_walk_x4.png 입니다.

g2부터 g6는 아래 4차 끝에 있습니다.
다르게 된 점: 걷기 4칸은 발을 번갈아 크게 내딛습니다. 두 발을 나란히 모은 칸은 없습니다. 앉은 그림은 의자 없이 무릎을 굽히고 발이 아래를 향합니다.

## 4차 끝

g1에 이어 g2부터 g6까지 서기, 걷기 4칸, 앉기를 저장했습니다. 높이는 224입니다. 배경은 투명이고 바닥 그림자는 없습니다. 떨어진 초록 점은 지웠고, g1 앉기 그림에 남아 있던 초록 픽셀도 지웠습니다.

- people/guest_g2_stand.png (109x224), guest_g2_walk_x4.png (392x224), guest_g2_sit.png (113x224): 회사원, 갈색 단발, 베이지 코트, 어깨 가방
- people/guest_g3_stand.png (108x224), guest_g3_walk_x4.png (392x224), guest_g3_sit.png (115x224): 할아버지, 흰 머리, 안경, 갈색 가디건
- people/guest_g4_stand.png (123x224), guest_g4_walk_x4.png (472x224), guest_g4_sit.png (137x224): 꼬마, 양갈래, 노란 우비, 빨간 장화
- people/guest_g5_stand.png (107x224), guest_g5_walk_x4.png (400x224), guest_g5_sit.png (116x224): 청년, 베이지 모자, 하늘색 재킷
- people/guest_g6_stand.png (115x224), guest_g6_walk_x4.png (416x224), guest_g6_sit.png (137x224): 언니, 긴 갈색 머리, 연보라 스웨터, 크림색 치마

못 그린 것: 없습니다.
다르게 된 점: 걷기 4칸은 g1처럼 발을 번갈아 크게 내딛습니다. 두 발을 나란히 모은 칸은 없습니다.

## 5차 걷기

사람 12명의 걷기 4칸을 다시 그렸습니다. 옛 파일은 지우거나 덮지 않았습니다. 배경은 투명입니다. 모두 왼쪽을 보는 옆모습이고, 발끝 높이를 맞췄습니다. 1칸은 왼발을 크게 앞으로, 2칸은 두 다리를 모으고 몸이 조금 위로, 3칸은 오른발을 앞으로, 4칸은 다시 다리를 모읍니다. 팔은 다리와 반대로 흔듭니다.

- people/staff_walk_x4_v2.png (876x240)
- people/guest_g1_walk_x4_v2.png (808x221)
- people/guest_g2_walk_x4_v2.png (724x224)
- people/guest_g3_walk_x4_v2.png (764x222)
- people/guest_g4_walk_x4_v2.png (784x227)
- people/guest_g5_walk_x4_v2.png (776x228)
- people/guest_g6_walk_x4_v2.png (800x227)
- people/seller_walk_x4_v2.png (888x229)
- people/haram_walk_x4_v2.png (940x233)
- people/part_walk_x4_v2.png (908x235)
- people/truck_driver_walk_x4_v2.png (884x232)
- people/grandma_walk_x4_v2.png (804x224)

못 그린 것: 없습니다.

판매원만 고쳤습니다. people/seller_walk_x4_v3.png (888x229). 여행가방은 네 칸 모두 없고 어깨 가방만 있습니다. v2 파일은 그대로 두었습니다.
