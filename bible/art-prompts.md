# 그림 작업 지시서 — 골목 고양이 찻집

> **이 문서를 받은 그림 에이전트에게.** 이 문서만 읽고 일을 끝낼 수 있게 썼습니다. 위에서부터 차례로 따라 하세요.

---

## 0. 지금 할 일 — 가구 다시 그리기 (2차)

1차로 받은 가구 그림은 **바닥판·바닥 마름모를 같이 그려서** 게임 바닥과 각도가 맞지 않았습니다. 이번에는 **바닥 없이 가구만** 다시 그립니다.

1. **다시 그릴 것:** 5-5 가구 표의 **모든 그림과 상태 그림**입니다. ★ 7개부터 그리고, 먼저 `counter_wood`, `table_round`, `tower_basic`, `sofa_one` **4장만 그린 뒤 멈추고** `README.md` 에 "2차 시험 4장 끝"이라고 적어 사람의 확인을 받습니다. 확인을 받으면 나머지를 그립니다.
2. **규칙** (1차와 다른 점)
   - 가구 **하나만** 그립니다. **바닥, 바닥 마름모, 바닥판, 러그, 땅, 그림자는 그리지 않습니다.** 배경은 투명.
   - 받침(돌 화덕 바닥, 나무 받침 등)이 필요해 보여도 그리지 않습니다. 게임이 칸 크기에 맞춰 그립니다.
   - 상자 모양 부분의 아래 모서리는 2:1 기울기(약 26.6°)를 따르고, 왼쪽 아래(front-left)를 봅니다.
   - 물체가 바닥에 닿는 가장 아래 지점이 그림 아래 가운데에 오게 둡니다. 여백 8~16px.
   - 문장은 5-5의 새 머리 문장 + 표의 문장을 씁니다.
3. **저장:** 같은 폴더 `inbox\art\furniture\` 에 **이름 끝에 `_v2`** 를 붙입니다. 상태 그림은 상태 덧붙임 뒤에 붙입니다.
   - 예: `counter_wood_v2.png`, `snack_cart_empty_v2.png`, `oven_brick_on_v2.png`
   - 1차 그림은 지우거나 덮어쓰지 않습니다. 게임은 가장 큰 번호를 씁니다.
   - `manifest.json` 에 한 줄씩 더하고, `note` 에 `"2차: 바닥 없음"` 이라고 적습니다.
4. 가구 다음에는 아래 **0-2** 를 그립니다. 그 밖의 묶음(장면 등)은 이번에 그리지 않습니다.

## 0-2. 이어서 할 일 — 고양이 동작·손님 머리·새 아이콘 (3차)

가구 2차(0장)를 사람이 확인한 뒤에 그립니다. 저장 규칙은 4장과 같고, 이미 있는 이름이면 `_v2` 를 붙입니다.

### A. 고양이 걷기·달리기 (1차 그림이 앉은 그림과 화풍이 달라 못 씀)
- **반드시 `inbox\art\cat\cat_sit_body.png` 를 참고 이미지로 넣고**, 같은 굵기의 외곽선·같은 몸 비율·같은 크기로 그립니다.
- 4칸 가로 한 줄(`_x4`), 칸 크기 똑같이. 칸마다 다리 자세가 **분명히 달라야** 합니다.
  - 걷기: 1칸 왼앞발+오른뒷발 앞으로 → 2칸 네 발 모임 → 3칸 오른앞발+왼뒷발 앞으로 → 4칸 네 발 모임
  - 달리기: 1칸 몸 쭉 펴고 앞발 뻗음 → 2칸 네 발 모두 공중 → 3칸 몸 웅크리고 뒷발이 앞으로 → 4칸 앞발 착지
- 층 나누기는 앉은 그림과 같습니다: `_body`(연회색, 무늬 없음), 무늬 6가지(`_tabby` `_tuxedo` `_spots` `_patch` `_point` `_socks`, 짙은 회색 #202020, **몸과 같은 칸에 같은 자리**), `_face`.
- 파일: `cat_walk_body_x4.png`, `cat_walk_tabby_x4.png` … `cat_walk_face_x4.png`, `cat_run_body_x4.png` … (각각 `_v2`)
- 문장: `same cat as the reference, same outline and proportions, side view walking toward front-left, 4 frames in one row, clearly different leg poses per frame`

### B. 손님 머리 3가지 (1차 그림은 뒷모습이라 얼굴을 가림)
- `inbox\art\people\guest_body_stand.png` 와 `guest_hair_bob.png` 를 참고로 넣습니다.
- **앞모습**이고, **얼굴 자리(이마 아래~턱)는 비워** 둡니다(투명). 연회색 한 가지 색(게임이 칠함).
- 파일: `guest_hair_bun_v2.png`(올림머리), `guest_hair_long_v2.png`(긴 머리), `guest_hair_cap_v2.png`(모자)
- 문장: `ONLY the hair of this chibi guest in light gray, FRONT view, the face area left completely empty and transparent: hair bun on top / long straight hair down to shoulders / baseball cap with short hair`

### C. 새 아이콘 (메뉴·창에 씀) → `icon\`, 96×96
| 파일 | 무엇 | 문장 |
|---|---|---|
| `ic_dex.png` | 고양이 도감 | `small open album book with a cat paw print on the cover` |
| `ic_goals.png` | 오늘의 목표 | `small clipboard with three check boxes, one checked` |
| `ic_build.png` | 가구 짓기 | `small wooden hammer crossed with a tiny paint brush` |
| `ic_mood.png` | 분위기 점수 | `small cozy house with a heart above the chimney` |

### 끝나면
- `README.md` 에 "3차 끝"과 그린 파일 목록, 못 그린 것을 적습니다.

## 0-3. 손님 캐릭터 새로 그리기 (4차)

지금 손님은 회색 마네킹 몸(`guest_body_*`)에 머리카락·얼굴을 겹치고 색을 칠해 만드는데, 직원 그림과 비교하면 어색합니다.
그래서 손님도 **직원처럼 한 장으로 완성된 캐릭터**로 새로 그립니다. 마네킹·머리·얼굴 따로 그리기는 이제 하지 않습니다.

- **반드시 `inbox\art\people\staff_stand.png` 와 `staff_walk_x4.png` 를 참고 이미지로 넣고** 같은 화풍·같은 머리 크기·같은 몸 비율(2등신 반)·같은 선 굵기로 그립니다.
- 모두 **왼쪽 아래를 봄**(직원 그림과 같은 방향, 3/4 앞모습, 얼굴이 보임). 게임이 좌우를 뒤집어 씁니다.
- 손님 한 명마다 3개 파일:
  - `guest_<번호>_stand.png` — 서 있기 1칸
  - `guest_<번호>_walk_x4.png` — 걷기 4칸 가로 한 줄, 칸 크기 똑같이, **칸마다 다리 모양이 분명히 다름** (왼발 앞 → 모음 → 오른발 앞 → 모음)
  - `guest_<번호>_sit.png` — 의자 없이 **앉은 자세만**(무릎 굽혀 앉음, 발은 아래로), 같은 방향. 의자는 게임이 그립니다.
- 세 파일 모두 같은 사람으로 보이게 (머리 모양·옷·색이 똑같이). 배경 투명, 바닥 그림자 없음.
- 크기: 서기 그림 높이는 `staff_stand.png` 와 같은 비율(4배 크기 규칙 그대로).

| 번호 | 누구 | 문장 |
|---|---|---|
| `g1` | 대학생 | `chibi college student, short black hair, mint green hoodie, blue jeans, small backpack` |
| `g2` | 회사원 | `chibi office worker woman, brown bob hair, beige trench coat, small shoulder bag` |
| `g3` | 할아버지 | `chibi kind grandfather, short white hair, round glasses, brown knit cardigan, gray trousers` |
| `g4` | 꼬마 | `chibi little girl, two short pigtails, yellow raincoat, red rain boots` |
| `g5` | 청년 | `chibi young man, baseball cap, soft sky-blue denim jacket, white t-shirt` |
| `g6` | 언니 | `chibi young woman, long wavy chestnut hair, lavender knit sweater, cream long skirt` |

문장 앞에는 3-1의 공통 그림체 문장을 붙이고, 뒤에 `, facing front-left, same art style as the reference staff character` 를 붙입니다.
저장: `inbox\art\people\` (예: `guest_g1_stand.png`, `guest_g1_walk_x4.png`, `guest_g1_sit.png`). manifest.json 에도 적습니다.

### 끝나면
- `README.md` 에 "4차 끝"과 파일 목록, 못 그린 것을 적고, 요청한 대화에 chat_send 로 알려 줍니다.

---

## 1. 맡은 일

- 브라우저용 고양이 카페 경영 게임 「골목 고양이 찻집」에 쓸 **그림 파일(PNG)** 을 그려서 정해진 폴더에 저장합니다.
- 지금 게임의 그림은 모두 코드로 그린 도형입니다. 이것을 **귀엽고 따뜻한 손그림 느낌**의 그림으로 바꾸려고 합니다.
- 할 일: 이 문서 5장의 그림 목록을 그리고 → 4장의 규칙대로 저장하고 → 기록을 남깁니다.
- 하지 않는 일: 게임 코드를 고치거나 그림을 게임에 연결하지 않습니다. 그 일은 게임 에이전트가 따로 합니다.

### 게임 한 줄 소개
골목 끝 작은 찻집에 길고양이들을 들이고, 가구를 놓아 자리를 만들어 주며 함께 가게를 키우는 느긋한 수집·경영 게임입니다. 화면은 **아이소메트릭(2:1) 실내 한 칸 방**입니다. 뒤쪽 벽 두 면과 마루 바닥이 있고, 왼쪽 벽에 출입문과 간판, 오른쪽 벽에 창문이 있습니다.

---

## 2. 작업 순서

1. **1단계: 기준 그림 3장** (5-1)을 그려 `ref\` 에 저장합니다.
   - 저장하고 나서 `inbox\art\README.md` 에 "1단계 끝"이라고 적고, **여기서 멈추고 사람에게 확인을 받습니다.** 그림체가 정해져야 나머지를 맞출 수 있기 때문입니다.
   - 사람이 다시 그리라고 하면 `_v2`, `_v3` 을 붙여 새로 저장합니다(덮어쓰지 않음).
2. **2단계부터**는 사람이 고른 기준 그림을 **참고 이미지로 같이 넣고** 그립니다. 그래야 그림체가 맞습니다.
3. 그리는 순서는 5장 차례(방 → 처음 가구 7개(5-5의 ★) → 고양이 → 사람 → 나머지 가구 → 벽 장식 → 아이콘 → 장면)를 따릅니다. 앞의 것일수록 게임에서 먼저 쓰입니다.
4. 그림을 하나 저장할 때마다 `manifest.json` 에 기록합니다(4-4).
5. 다 끝나면(또는 멈추게 되면) `README.md` 에 결과를 적습니다(4-5).

---

## 3. 그림체와 크기

### 3-1. 공통 그림체 문장 — 모든 문장 앞에 그대로 붙입니다

```
Cute cozy hand-drawn game sprite, soft rounded shapes, thin warm-brown outlines (#4a3a33), gentle flat shading with one soft highlight, warm paper-like palette: terracotta #e07a5f, sage green #81b29a, butter yellow #f2cc8f, cream #fffaf2, ink brown #4a3a33. Isometric 2:1 view, camera looking from the front, objects facing front-left, light from the top-left. Chibi proportions, small blush on characters. Clean silhouette, no text, no watermark, no shadow on the ground, transparent background, centered, full object visible.
```

- 색: 테라코타 `#e07a5f`, 세이지 `#81b29a`, 버터 `#f2cc8f`, 크림 `#fffaf2`, 잉크 브라운 `#4a3a33`. 이 다섯 색을 중심으로 씁니다.
- 고양이와 사람은 **동글동글한 2등신**, 얇은 갈색 외곽선, 볼터치가 있습니다.
- 바닥 그림자는 그리지 않습니다(게임이 그립니다).

### 3-2. 크기 (모두 게임 화면의 4배로 그림)

| 항목 | 게임 화면 | **그릴 크기 (4배)** |
|---|---|---|
| 바닥 한 칸 (마름모) | 64 × 32 | **256 × 128** |
| 벽 높이 | 112 | **448** |
| 가구 높이 | 5장 표의 "높이" | 그 값 × 4 (예: 높이 34 → 136px 정도) |
| 고양이 (앉기) | 높이 약 30 | 높이 약 120 |
| 사람 (서기) | 높이 약 50 | 높이 약 200 |

- **방향:** 방향이 있는 물체는 모두 **왼쪽 아래(front-left)를 향한 모습 한 가지만** 그립니다. 반대 방향은 게임이 좌우로 뒤집어 씁니다.
- **바닥 기준점:** 가구·고양이·사람은 **물체가 바닥에 닿는 가장 아래 지점이 그림의 아래 가운데**에 오게 둡니다. 바닥 마름모는 그리지 않습니다. 물체 둘레 여백은 8~16px만 남깁니다.
- 장면 그림(5-7)과 아이콘(5-8)은 표에 적힌 크기 그대로 그립니다.

---

## 4. 저장 규칙

### 4-1. 어디에
- 모든 그림은 **`D:\Claude\CatCafe\inbox\art\`** 아래에 저장합니다. 폴더가 없으면 만듭니다.
- 묶음마다 하위 폴더를 씁니다.

| 폴더 | 담는 것 | 이 문서의 장 |
|---|---|---|
| `ref\` | 기준 그림 | 5-1 |
| `room\` | 바닥·벽·문·창문·간판 | 5-2 |
| `cat\` | 고양이 | 5-3 |
| `people\` | 사람 | 5-4 |
| `furniture\` | 가구 | 5-5 |
| `wall\` | 벽에 거는 것 | 5-6 |
| `scene\` | 타이틀·오프닝·바깥 장면 | 5-7 |
| `icon\` | 아이콘 | 5-8 |

- 예: `D:\Claude\CatCafe\inbox\art\furniture\table_round.png`
- **`inbox\art\` 밖의 파일은 만들거나 고치지 않습니다.** 특히 `game\`, `bible\` 폴더는 건드리지 않습니다.

### 4-2. 파일 형식
- **PNG, RGBA(투명 배경), sRGB.** JPG·WEBP는 쓰지 않습니다.
- 투명 배경을 못 만들면 단색 **`#00ff00`** 배경으로 저장하고, manifest에 `"bg": "#00ff00"` 이라고 적습니다. 배경은 게임 에이전트가 지웁니다.

### 4-3. 파일 이름
- 5장 표의 **파일 이름을 그대로** 씁니다. 영문 소문자·숫자·`_`만 씁니다.
- **상태 그림**은 표에 적힌 덧붙임을 이름 끝에 붙입니다. 예: `oven_brick_on.png`, `snack_cart_empty.png`
- **여러 칸 동작**(걷기 4칸 등)은 한 파일에 **가로 한 줄, 칸 크기를 똑같이** 그리고 이름 끝에 칸 수를 붙입니다. 예: `cat_walk_body_x4.png`
- **다시 그린 그림**은 덮어쓰지 않고 번호를 붙입니다. 예: `table_round_v2.png`. 게임 에이전트는 가장 큰 번호를 씁니다.
- 한 장에 여러 물체가 같이 나왔으면 잘라서 따로 저장합니다. 자르지 못하면 `_sheet` 를 붙여 저장하고 manifest의 `note` 에 무엇이 어디 있는지 적습니다.

### 4-4. 기록: `D:\Claude\CatCafe\inbox\art\manifest.json` (꼭)
그림을 하나 저장할 때마다 `items` 에 한 줄을 더합니다. 파일이 없으면 `{ "items": [] }` 로 만듭니다.

```json
{ "items": [
  { "file": "furniture/table_round.png",
    "for": "table_round",
    "size": [256, 220],
    "frames": 1,
    "bg": "transparent",
    "tool": "쓴 도구·모델 이름",
    "prompt": "실제로 넣은 문장 전체",
    "seed": 12345,
    "ref": "ref/ref_scene.png",
    "license": "도구 약관상 상업 이용 가능 여부",
    "note": "" }
] }
```
- `for`: 5장 표의 파일 이름에서 `.png` 를 뺀 것
- `size`: 실제 그림의 가로·세로 px
- `frames`: 여러 칸 동작이면 칸 수, 아니면 1
- `seed`: 모르면 `null`

### 4-5. 마무리 보고: `D:\Claude\CatCafe\inbox\art\README.md`
아래 네 가지를 짧게 적습니다.
1. 그린 것 (개수와 묶음)
2. 못 그린 것과 이유
3. 그림체·크기가 문서와 다르게 된 것
4. 사람이 확인해야 할 것

### 4-6. 하지 말 것
- 다른 게임·만화·브랜드의 캐릭터, 로고, 그림을 따라 그리거나 참고 이미지로 넣지 않습니다. 참고 이미지는 이 작업에서 그린 기준 그림(`ref\`)만 씁니다.
- 그림 안에 글자, 숫자, 서명, 워터마크를 넣지 않습니다. 간판·전단지의 글자는 게임이 씁니다.
- 유료 도구를 쓸 때는 사람이 허락한 범위 안에서만 씁니다.

---

## 5. 그림 목록

모든 문장 앞에 **3-1 공통 그림체 문장**을 붙입니다. 문장은 영어로 씁니다(그림 AI가 영어를 더 잘 알아듣습니다). 한국어는 무엇을 그리는지 설명하는 용도입니다.

### 5-1. 기준 그림 → `ref\` (1단계, 끝나면 멈춤)

| 파일 이름 | 무엇 | 문장 |
|---|---|---|
| `ref_scene.png` | 카페 한 장면 (그림체 확인용, 1600×1200) | `A small cozy cat teahouse interior in an alley, isometric room with two back walls and wooden floor, a round tea table, a rattan cat bed, a snack cart, a cat tower, a potted monstera, three chubby cats (orange tabby, gray, white) sitting and loafing, warm afternoon light through the right-wall window, a wooden door and small blank signboard on the left wall.` |
| `ref_cat.png` | 치즈 줄무늬 고양이 앉은 모습 | `One chubby chibi cat, orange cream tabby with soft stripes, sitting facing front-left, big round eyes, tiny pink nose, blush on cheeks, short round tail curled around paws.` |
| `ref_furniture.png` | 동그란 찻상 | `One round low wooden tea table with a teapot and two cups on it, isometric, standing on one floor tile.` |

### 5-2. 방 → `room\`

| 파일 이름 | 무엇 | 문장 |
|---|---|---|
| `floor_wood.png` | 마루 한 칸, 이어 붙여 씀 (256×128) | `One isometric diamond floor tile, warm honey-brown wooden planks, seamless edges so tiles connect, exactly 256x128 diamond.` |
| `floor_wood_alt.png` | 마루 한 칸, 조금 밝은 결 (바둑판처럼 섞어 씀) | 위 문장 + `, slightly lighter wood grain variant` |
| `wall_left.png` | 왼쪽 뒷벽 한 칸 (폭 바닥 1칸, 높이 448) | `One isometric back-left wall segment, cream striped wallpaper, wooden baseboard and thin wooden top trim, seamless left and right edges, width of one floor tile.` |
| `wall_right.png` | 오른쪽 뒷벽 한 칸 | 위 문장에서 `back-left` → `back-right` |
| `door_closed.png` | 왼쪽 벽 출입문, 닫힘 | `A rounded-top wooden cafe door on an isometric left wall, small fish-shaped window, brass handle, closed.` |
| `door_open.png` | 왼쪽 벽 출입문, 열림 | 위 문장에서 `closed` → `swung open inward, warm light from outside` |
| `window_day.png` | 오른쪽 벽 창문, 낮 | `A wooden-framed cafe window on an isometric right wall, small cream curtains, blue daytime sky outside.` |
| `window_night.png` | 오른쪽 벽 창문, 밤 | 위 문장에서 `blue daytime sky outside` → `dark night outside, warm yellow light on the frame` |
| `sign_board.png` | 왼쪽 벽 간판, 글자 없음 | `A blank dark-wood signboard hanging on an isometric left wall, small cat-ear shapes on the top corners, no text.` |
| `room_edge.png` | 바닥 앞쪽 테두리 (두께) | `Isometric floor slab front edge, thick wooden border, one tile wide.` |

### 5-3. 고양이 → `cat\`

게임의 고양이는 **털색 6 × 무늬 7 × 눈 색 4**를 조합합니다. 조합마다 그리지 않고 **층 3개로 나눠** 그립니다. 게임이 층을 겹치고 색을 칠합니다.

| 층 | 그리는 법 | 파일 이름 |
|---|---|---|
| 몸 | 무늬 없이 **아주 연한 회색**, 얼굴은 비워 둠 | `cat_<자세>_body.png` |
| 무늬 | 몸과 **같은 캔버스·같은 위치**에 무늬만 **검은색 한 가지**로, 나머지는 투명 | `cat_<자세>_<무늬>.png` |
| 얼굴 | 눈·코·입·볼터치만. 눈은 **흰자 + 검은 눈동자 + 흰 반짝이** (눈동자 색은 게임이 칠함) | `cat_<자세>_face.png`, `cat_<자세>_face_closed.png` (감은 눈 `^ ^`) |

- **세 층은 캔버스 크기와 고양이 위치가 똑같아야** 정확히 겹칩니다. 몸을 먼저 그리고, 그 그림을 참고 이미지로 넣어 무늬와 얼굴을 그립니다.
- 여러 칸 동작은 파일 이름 끝에 `_x4` 를 붙입니다. 예: `cat_walk_body_x4.png`, `cat_walk_tabby_x4.png`, `cat_walk_face_x4.png`

**자세 6가지** (`<자세>` 자리에 넣는 이름)

| `<자세>` | 무엇 | 칸 | 자세 문장 |
|---|---|---|---|
| `sit` | 앉기 (쉬는 중) | 1 | `sitting, facing front-left` |
| `loaf` | 식빵 자세 (일하는 중) | 1 | `loaf pose with paws tucked under, eyes half closed` |
| `walk` | 걷기 (옆모습) | 4 | `walking cycle, side view facing left, 4 frames in one row, equal spacing` |
| `sleep` | 잠 (침대·캣타워) | 1 | `curled up asleep in a round ball, tail wrapped around` |
| `run` | 달리기 (캣휠) | 4 | `running cycle, side view facing left, 4 frames in one row, equal spacing` |
| `paw` | 앞발 들기 (모빌·장난감) | 1 | `standing on hind legs, batting with one front paw` |

**몸 문장:** `One chubby chibi cat, plain very light gray fur with no pattern, simple round shapes, blank face with no eyes, ` + 자세 문장

**무늬 문장:** `ONLY the fur pattern of this cat in solid black on a transparent background, matching the reference pose exactly, ` + 아래 무늬 문장

| `<무늬>` | 이름 | 무늬 문장 |
|---|---|---|
| (없음) | 단색 | 그리지 않음 |
| `tabby` | 줄무늬 | `soft curved stripes on head, back and tail` |
| `tuxedo` | 턱시도 | `dark coat everywhere except white chest, white muzzle and white paws (draw only the dark part)` |
| `spots` | 점박이 | `a few round spots on back and sides` |
| `patch` | 얼룩 | `two or three big irregular patches` |
| `point` | 포인트 | `darker ears, face mask, paws and tail tip like a siamese` |
| `socks` | 양말 | `dark coat everywhere except white socks on all four paws (draw only the dark part)` |

**얼굴 문장:** `ONLY the face parts of this cat on a transparent background, matching the reference pose exactly: two big round eyes with white sclera, black pupils and a white sparkle, tiny pink nose, small w-shaped mouth, pink blush ovals` (감은 눈은 `eyes` 부분을 `closed happy eyes like ^ ^` 로)

→ 자세 6 × (몸 1 + 무늬 6 + 얼굴 2) = **54장**

**고양이 덧붙임**

| 파일 이름 | 무엇 | 문장 |
|---|---|---|
| `kitten_sit_body.png` 외 | 새끼 고양이 앉기 (몸·무늬 6·얼굴 2, 위와 같은 층 방식) | `tiny kitten, oversized head, very short legs, sitting facing front-left` |
| `costume_fox.png` | 코스튬 「여우 망토」 (`ref_cat` 앉은 자세에 맞춤) | `ONLY a small orange fox-hood cape with ears and white fluffy trim, shaped to fit a sitting chibi cat, transparent background` |
| `costume_bee.png` | 코스튬 「꿀벌 조끼」 | `ONLY a small yellow-and-black striped bee vest with tiny wings, shaped to fit a sitting chibi cat, transparent background` |
| `costume_burn.png` | 코스튬 태우기 중 표시 | `small cute cartoon flame puff, warm orange` |

### 5-4. 사람 → `people\`

모두 **2등신, 동글동글, 둥근 머리**, 왼쪽 아래를 향함.
인물마다 `_stand.png`(서기 1칸) + `_walk_x4.png`(걷기 4칸)을 그립니다. 손님은 `_sit.png`(앉기)도 그립니다.

| 파일 이름 앞부분 | 누구 | 문장 |
|---|---|---|
| `staff` | 직원 | `chibi cafe staff, dark brown short hair, dark brown shirt, butter-yellow apron, friendly smile` |
| `part` | 아르바이트 | `chibi part-time helper, light brown hair in a small ponytail, sage green shirt, cream apron` |
| `guest_body` | 손님 바탕 (`_stand`, `_walk_x4`, `_sit`) | `chibi cafe guest, plain light gray clothes and light gray skin, no hair, blank face` — 피부색 4·옷색 5는 게임이 칠함 |
| `guest_hair_short` / `_bob` / `_long` / `_bun` / `_cap` | 손님 머리 5가지 (`guest_body_stand` 에 맞춰 머리만, 연회색) | `ONLY the hair of this chibi guest in light gray, matching the reference exactly: short hair / bob cut / long hair / hair bun / baseball cap` — 머리색 5는 게임이 칠함 |
| `guest_face_smile` / `_calm` / `_wink` / `_open` | 손님 얼굴 4가지 | `ONLY the face parts of this chibi guest, matching the reference exactly: smiling / calm / winking / open mouth surprised` |
| `grandma` | 윤 할머니 (튜토리얼 안내) | `kind chibi grandmother, silver-gray hair bun, round glasses, sage cardigan over a butter-yellow apron, warm smile` |
| `haram` | 하람 (옆집 이웃) | `cheerful chibi neighbor girl in her twenties, short black bob hair, terracotta hoodie, holding a small cat treat bag` |
| `seller` | 고양이 판매원 | `polite chibi traveling cat seller, navy vest, small briefcase, flat cap` |
| `truck_driver` | 간식 트럭 직원 | `chibi snack truck worker, pastel pink cap and striped apron` |

손님 머리·얼굴은 서기용 하나만 그리면 됩니다(걷기·앉기에도 같은 머리를 씁니다).

**튜토리얼 얼굴 (가슴 위 큰 그림, 512×512)**
윤 할머니·하람 각각 표정 4장.
문장: `bust portrait of ` + 위 인물 문장 + `, ` + 표정 + `, soft rounded illustration, no frame, transparent background`

| 표정 이름 | 표정 문장 |
|---|---|
| `base` | `gentle smile` |
| `joy` | `happy wink` |
| `curious` | `curious, mouth slightly open` |
| `sad` | `a little sad, small sweat drop` |

파일 이름: `grandma_base.png`, `grandma_joy.png`, `grandma_curious.png`, `grandma_sad.png`, `haram_base.png`, `haram_joy.png`, `haram_curious.png`, `haram_sad.png`

### 5-5. 가구 → `furniture\`

모든 문장 앞(공통 그림체 다음):
```
One single isometric furniture object only, NO floor, NO floor tile, NO base plate, NO rug, NO ground, NO cast shadow, transparent background. Bottom edges of box-shaped parts follow the isometric 2:1 angle (about 26.6 degrees), the object faces front-left, its lowest point touches the bottom center of the canvas,
```
- **바닥·바닥판·러그·그림자는 절대 그리지 않습니다.** 받침이 필요한 가구는 게임이 칸 크기에 맞춰 직접 그립니다.
- 상자 모양 부분(카운터, 진열대, 책장, 오븐, 상자 등)의 아래 모서리는 2:1 기울기(약 26.6°)를 따릅니다. 둥근 물체는 위에서 비스듬히 본 타원으로 그립니다.
**★ 표시 7개(의자 포함)는 처음 카페에 놓여 있는 가구**라 먼저 그립니다.

| 파일 이름 | 이름 | 높이 (1배) | 문장 | 상태 그림 (파일 이름 끝: 덧붙일 문장) |
|---|---|---|---|---|
| ★ `counter_wood.png` | 나무 카운터 | 34 | `small wooden cafe counter with a cash box and a tiny bell` | — |
| ★ `table_round.png` | 동그란 찻상 | 24 | `round low wooden tea table with teapot and two cups` | — |
| ★ `chair.png` | 의자 (찻상에 딸림) | 18 | `small round wooden stool with a cushion` | — |
| ★ `snack_cart.png` | 간식 진열대 | 34 | `small wooden snack cart with two shelves of cat treats in jars` | `_half`: `half empty` · `_empty`: `empty shelves` · `_old`: `treats look stale and gray` |
| ★ `sofa_one.png` | 1인 소파 | 38 | `small terracotta armchair with a plump cushion` | — |
| ★ `grass_pot.png` | 캣그라스 화분 | 26 | `terracotta pot with soil` | `_sprout`: `tiny green sprouts` · `_grown`: `lush tall cat grass` |
| `bed_basket.png` | 라탄 침대 | 20 | `round rattan cat bed with a cream cushion` | `_dirty`: `cushion messy with fur tufts` |
| `table_round2.png` | 꽃무늬 찻상 | 24 | `round tea table with a flower-pattern tablecloth, small vase, slice of cake` | — |
| `snack_cart2.png` | 유리 진열장 | 34 | `glass display case with pudding cups and cookies` | `_half` · `_empty` · `_old` (위와 같은 문장) |
| `oven_brick.png` | 벽돌 오븐 | 40 | `small dome brick oven with a round iron door` | `_on`: `warm fire glowing inside` |
| `oven_brick2.png` | 큰 벽돌 오븐 | 40 | `bigger brick oven with two iron doors and a chimney` | `_on`: `warm fire glowing inside` |
| `dryer_bamboo.png` | 대나무 건조대 | 44 | `bamboo drying rack` | `_on`: `full of small drying fish and jerky` |
| `tower_basic.png` | 3층 캣타워 | 56 | `three-level cat tower with sisal posts and round beige platforms` | — |
| `wheel.png` | 캣휠 | 46 | `big wooden cat exercise wheel on a stand` | — |
| `mouse_toy.png` | 태엽 쥐 | 12 | `tiny gray wind-up toy mouse with a key on its back` | — |
| `mobile.png` | 깃털 모빌 | 52 | `standing pole with feathers and a bell hanging on strings` | — |
| `catbox.png` | 종이 상자 | 18 | `open cardboard box, slightly worn` | — |
| `landmark_well.png` | 소원 우물 | 40 | `small round stone wishing well with a tiny wooden roof and a bucket` | `_ready`: `sparkles and a small gift floating above` |
| `giftbox.png` | 선물 상자 1등급 | 22 | `small gift box with a ribbon` | `_2`: `bigger box with a fancy ribbon` · `_3`: `shining golden gift box with sparkles` |
| `kitten_cushion.png` | 새끼 쿠션 | 12 | `soft round pastel pink floor cushion` | — |
| `stray_bowl.png` | 길고양이 밥그릇 | 12 | `empty ceramic cat food bowl with a fish pattern` | `_full`: `full of kibble` · `_dirty`: `with crumbs and stains` |
| `quiz_box.png` | 간식 퀴즈 상자 | 26 | `wooden box with a big question-mark tag and the lid slightly open` | — |
| `truck_sign.png` | 간식 트럭 간판 | 50 | `standing signpost with a cute snack-truck picture board, no text` | — |
| ★ `plant.png` | 몬스테라 화분 | 50 | `monstera plant in a white pot` | — |
| `lamp.png` | 노란 스탠드 | 50 | `floor lamp with a yellow fabric shade, light off` | `_on`: `glowing warm light` |
| `shelf.png` | 책장 | 50 | `small wooden bookshelf with colorful books and a tiny cat figurine` | — |
| `tank.png` | 작은 어항 | 50 | `round glass fish bowl on a little wooden stand with one goldfish` | — |
| `radio.png` | 옛날 라디오 | 50 | `vintage wooden radio on a small side table` | — |

### 5-6. 벽에 거는 것 → `wall\`

모든 문장 앞: `One small item hanging flat on an isometric back-left wall, ` (오른쪽 벽은 게임이 뒤집어 씀)

| 파일 이름 | 이름 | 문장 |
|---|---|---|
| `wall_clock.png` | 벽시계 | `round wooden wall clock with a cat-ear top` |
| `wall_frame.png` | 고양이 액자 | `small picture frame with a painting of a sleeping cat` |
| `wall_shelf.png` | 벽 선반 | `little wall shelf with two tiny jars and a small plant` |
| `wall_planter.png` | 걸이 화분 | `hanging macrame planter with trailing leaves` |

### 5-7. 타이틀·오프닝·바깥 장면 → `scene\`

장면 그림은 투명 배경이 아니어도 됩니다. 공통 그림체 문장의 `transparent background, centered, full object visible` 부분은 빼고 `storybook illustration` 을 붙입니다.

| 파일 이름 | 쓰는 곳 | 크기 | 문장 |
|---|---|---|---|
| `title_art.png` | 타이틀 화면 (위쪽에 로고 자리 비움) | 1080×1080 | `a tiny cat teahouse at the end of a narrow alley at dusk, warm window light, two chibi cats sitting by the door, a steaming cup, soft clouds, empty space at the top for a logo, no text` |
| `op_alley.png` | 오프닝 1: 비 오는 골목, 상자 속 아기 고양이 | 1080×1920 | `rainy night alley, gray-blue tones, a cardboard box with two tiny kittens peeking out, puddles, warm window lights far away, no text` |
| `op_notice.png` | 오프닝 2: 문 닫은 찻집 | 1080×1920 | `closed small teahouse with a rolled-down shutter in an alley after rain, a blank paper notice taped on the shutter, soft morning light, no text` |
| `op_flyer.png` | 오프닝 2: 크게 보이는 전단지 (글자는 게임이 씀) | 720×900 | `a cute cream paper flyer with a cat drawing and blank lines, slightly tilted, no text` |
| `op_dream.png` | 오프닝 3: 상상 속 찻집 | 1080×1920 | `dreamy thought-bubble illustration of a cozy cat teahouse with a terracotta front, two cats in front, warm pastel colors, sparkles, no text` |
| `guide_front.png` | 가게 앞 보기 | 1600×1000 | `isometric exterior of a small cat teahouse in an alley, front wall with a door and a blank signboard, cobblestone path in front for a queue of guests, potted plants, no text` |
| `hunt_roof.png` | 사냥: 지붕 위 | 1080×1080 | `rooftops of an old Korean alley neighborhood at sunset, low tiled roofs and high roofs, laundry lines, cute and calm` |
| `hunt_river.png` | 사냥: 개울가 | 1080×1080 | `small stream with stepping stones and a reed field, gentle afternoon light, cute and calm` |
| `truck.png` | 간식 트럭 (투명 배경) | 512×384 | `cute pastel pink cotton-candy snack truck, isometric, facing front-left, with an awning and a small window, no text, transparent background` |

### 5-8. 아이콘 → `icon\`

모든 문장 앞(공통 그림체 다음): `Single game UI icon, 128x128, bold simple shape, thick soft outline, `

**재화·아이템**

| 파일 이름 | 무엇 | 문장 |
|---|---|---|
| `ic_gold.png` | 골드 | `stack of gold coins with a paw print` |
| `ic_bangul.png` | 방울 | `small golden cat bell` |
| `ic_goldbangul.png` | 골드방울 | `shiny big golden bell with a sparkle and a red ribbon` |
| `ic_coupon.png` | 쿠폰 | `paper coupon with a paw stamp` |
| `ic_catfood.png` | 캣푸드 | `small cat food can with a fish label` |
| `ic_mouse.png` | 쥐 | `small gray toy mouse` |
| `ic_heart.png` | 하트 | `plump pink heart` |
| `ic_coin.png` | 코인 (미니게임) | `round silver coin with a cat face` |
| `ic_ticket.png` | 티켓 | `pastel ticket stub` |
| `ic_thread.png` | 실 (5색은 게임이 칠함) | `spool of light gray thread` |
| `ic_wool.png` | 울 (3색은 게임이 칠함) | `ball of light gray yarn` |
| `ic_exp.png` | 카페 경험치 | `yellow star with a tiny teacup` |
| `ic_stamp.png` | 도장 | `round red paw stamp` |
| `ic_fish_cookie.png` | 생선 쿠키 | `fish-shaped cookie` |
| `ic_chicken_muffin.png` | 닭가슴살 머핀 | `muffin with a small chicken drumstick on top` |
| `ic_dried_anchovy.png` | 말린 멸치 | `three little dried anchovies` |
| `ic_salmon_jerky.png` | 연어 육포 | `pink salmon jerky strip` |
| `ic_catgrass.png` | 캣그라스 | `bunch of fresh cat grass` |
| `ic_toy_feather.png` | 깃털 낚싯대 | `feather wand cat toy` |
| `ic_toy_yarn.png` | 털실 공 | `yarn ball cat toy` |
| `ic_toy_laser.png` | 레이저 점 | `glowing red laser dot` |

**아래 메뉴 6개**

| 파일 이름 | 메뉴 | 문장 |
|---|---|---|
| `ic_nav_shop.png` | 상점 | `shopping bag` |
| `ic_nav_edit.png` | 꾸미기 | `small hammer` |
| `ic_nav_cats.png` | 고양이 | `cat face` |
| `ic_nav_storage.png` | 보관함 | `storage box` |
| `ic_nav_friends.png` | 친구 | `two friends' heads` |
| `ic_nav_more.png` | 더보기 | `three horizontal lines menu` |

**말풍선 안 아이콘** (손님·가구 위에 뜨는 작은 그림)

| 파일 이름 | 쓰는 곳 | 문장 |
|---|---|---|
| `bb_teacup.png` | 접대 주문 (동그란 찻상) | `teacup` |
| `bb_cake.png` | 접대 주문 (꽃무늬 찻상) | `slice of cake` |
| `bb_dango.png` | 간식 (진열대) | `dango skewer` |
| `bb_pudding.png` | 간식 (유리 진열장) | `pudding cup` |
| `bb_money.png` | 돈 받기 | `money pouch with coins` |
| `bb_purse.png` | 직원 주머니 | `small purse` |
| `bb_broom.png` | 청소 | `broom` |
| `bb_check.png` | 완료 | `green check mark` |
| `bb_hearts.png` | 교배 완료 | `two pink hearts` |
| `bb_briefcase.png` | 판매원 | `briefcase` |
| `bb_flame.png` | 코스튬 태우기 | `small flame` |

---

## 6. 끝났는지 확인 (완료 기준)

- [ ] 1단계: `ref\` 3장 저장, README에 "1단계 끝", 사람 확인 받음
- [ ] 5-2 ~ 5-8의 모든 파일이 표의 이름대로 있음 (못 그린 것은 README에 이유)
- [ ] 모든 파일이 PNG RGBA, 3-2 크기·방향·바닥 기준점 규칙을 지킴
- [ ] 고양이 층(몸·무늬·얼굴)은 자세마다 캔버스 크기와 위치가 같음
- [ ] 여러 칸 동작은 가로 한 줄, 칸 크기 같음, 이름 끝 `_x4`
- [ ] 그림 안에 글자·워터마크 없음
- [ ] `manifest.json` 에 모든 파일이 한 줄씩 있음
- [ ] `README.md` 에 마무리 보고 4가지가 있음
- [ ] `inbox\art\` 밖의 파일은 건드리지 않음
