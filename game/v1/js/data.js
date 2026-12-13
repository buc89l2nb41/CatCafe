// 골목 고양이 찻집 — 게임 데이터 (밸런스 숫자는 여기서 고칩니다)

export const TW = 64;          // 타일 가로(px)
export const TH = 32;          // 타일 세로(px)
export const WALL_H = 112;     // 벽 높이(px)
export const TAU = Math.PI * 2;
export const SAVE_KEY = 'golmok-cat-teahouse-v1';

export const COLORS = [
  { id: 'white', name: '하양', base: '#f7f3eb', mark: '#bcb4a7' },
  { id: 'black', name: '까망', base: '#35302f', mark: '#5e5753' },
  { id: 'cheese', name: '치즈', base: '#f2a55a', mark: '#c86e25' },
  { id: 'blue', name: '잿빛', base: '#9ca7b3', mark: '#66717e' },
  { id: 'cream', name: '크림', base: '#f2dcb6', mark: '#cfa36d' },
  { id: 'choco', name: '초코', base: '#8c6045', mark: '#573826' },
];
export const COLOR = Object.fromEntries(COLORS.map(c => [c.id, c]));

export const PATTERNS = [
  { id: 'solid', name: '단색', rarity: 1 },
  { id: 'tabby', name: '줄무늬', rarity: 1 },
  { id: 'tuxedo', name: '턱시도', rarity: 2 },
  { id: 'spots', name: '점박이', rarity: 2 },
  { id: 'patch', name: '얼룩', rarity: 3 },
  { id: 'point', name: '포인트', rarity: 3 },
];
export const PATTERN = Object.fromEntries(PATTERNS.map(p => [p.id, p]));

export const EYES = ['#e9c444', '#8fc463', '#6db2e3', '#de8a35'];

export const TRAITS = [
  { id: 'lazy', name: '느긋함', desc: '자리에서 버는 코인 +15%' },
  { id: 'sweet', name: '애교쟁이', desc: '애정이 2배로 올라요' },
  { id: 'explorer', name: '모험가', desc: '산책 시간 -25%, 산책 보상 +50%' },
  { id: 'lucky', name: '행운아', desc: '코인을 받을 때 가끔 2배' },
];
export const TRAIT = Object.fromEntries(TRAITS.map(t => [t.id, t]));

export const CAT_NAMES = ['콩이', '두부', '보리', '호떡', '모찌', '율무', '깨비', '단추', '구름', '밤톨',
  '라떼', '녹차', '쿠키', '망고', '순무', '감자', '별이', '호두', '땅콩', '만두', '유자', '팥떡', '솜이',
  '누룽지', '도토리', '미역', '김밥', '완두', '곶감', '인절미'];

// type: seat = 고양이가 앉아 코인을 버는 자리, decor = 분위기(전체 수입 +%)
// rate: 분당 코인, seatH: 고양이가 앉는 높이(px), hgt: 누르기 판정 높이(px)
export const FURNITURE = [
  { id: 'cushion', name: '폭신 방석', type: 'seat', cost: 40, rate: 10, unlock: 1, seatH: 5, hgt: 14, desc: '고양이가 제일 먼저 찾는 자리' },
  { id: 'teatable', name: '낮은 찻상', type: 'seat', cost: 160, rate: 24, unlock: 1, seatH: 14, hgt: 22, desc: '찻잔 옆에서 꾸벅꾸벅' },
  { id: 'basket', name: '라탄 바구니', type: 'seat', cost: 450, rate: 50, unlock: 2, seatH: 9, hgt: 20, desc: '쏙 들어가면 나올 생각이 없어요' },
  { id: 'tower', name: '캣타워', type: 'seat', cost: 1300, rate: 110, unlock: 3, seatH: 43, hgt: 52, desc: '높은 곳에서 손님 구경' },
  { id: 'sofa', name: '1인 소파', type: 'seat', cost: 3800, rate: 240, unlock: 4, seatH: 10, hgt: 38, desc: '찻집에서 제일 푹신한 자리' },
  { id: 'hammock', name: '창가 해먹', type: 'seat', cost: 10000, rate: 500, unlock: 6, seatH: 17, hgt: 40, desc: '흔들흔들 낮잠 명당' },
  { id: 'plant', name: '몬스테라 화분', type: 'decor', cost: 60, charm: 3, unlock: 1, hgt: 40, desc: '초록초록 기분 전환' },
  { id: 'lamp', name: '노란 스탠드', type: 'decor', cost: 250, charm: 6, unlock: 2, hgt: 58, desc: '밤이 되면 따뜻하게 빛나요' },
  { id: 'shelf', name: '책장', type: 'decor', cost: 900, charm: 12, unlock: 3, hgt: 66, desc: '손님이 두고 간 책들' },
  { id: 'tank', name: '작은 어항', type: 'decor', cost: 2500, charm: 25, unlock: 5, hgt: 40, desc: '고양이들의 텔레비전' },
  { id: 'radio', name: '옛날 라디오', type: 'decor', cost: 6000, charm: 45, unlock: 7, hgt: 40, desc: '하루 종일 잔잔한 노래' },
];
export const FURN = Object.fromEntries(FURNITURE.map(f => [f.id, f]));
export const MAX_FURN_LV = 5;

export const EXPAND = [
  { size: 5, cost: 0, lv: 1, cap: 4 },
  { size: 7, cost: 2500, lv: 3, cap: 8 },
  { size: 9, cost: 25000, lv: 6, cap: 14 },
];

// 찻집 레벨: 지금까지 모은 코인 합계 기준
export const LEVEL_EXP = [0, 300, 1500, 5000, 15000, 40000, 100000, 250000, 600000, 1500000];

export const TREAT_PRICE = 60;
export const TREAT_PACK = { n: 5, price: 270 };

export const REGIONS = [
  { id: 'market', name: '시장 골목', min: 3, unlock: 1, coins: [60, 120], treats: [0, 1], desc: '생선가게 앞을 기웃기웃' },
  { id: 'park', name: '느티나무 공원', min: 10, unlock: 2, coins: [150, 280], treats: [1, 2], desc: '벤치 밑에서 낮잠 한숨' },
  { id: 'river', name: '강둑 산책로', min: 30, unlock: 3, coins: [450, 800], treats: [2, 3], desc: '물새 구경하고 오기' },
  { id: 'roof', name: '달빛 지붕 위', min: 60, unlock: 4, coins: [1000, 1800], treats: [3, 5], friend: 0.4, desc: '가끔 귀한 친구를 데려와요' },
];
export const REGION = Object.fromEntries(REGIONS.map(r => [r.id, r]));

export const QUEST_TYPES = [
  { type: 'pet', text: n => `고양이 ${n}번 쓰다듬기`, n: () => 6 },
  { type: 'collect', text: n => `코인 ${n.toLocaleString('ko-KR')}개 모으기`, n: lv => 150 * lv },
  { type: 'treat', text: n => `간식 ${n}번 주기`, n: () => 3 },
  { type: 'walk', text: n => `산책 ${n}번 보내기`, n: () => 2 },
  { type: 'play', text: n => `놀아주기 ${n}번`, n: () => 2 },
  { type: 'buy', text: n => `가구 ${n}개 들이기`, n: () => 1 },
];
export const QUEST_TYPE = Object.fromEntries(QUEST_TYPES.map(q => [q.type, q]));
export const QUEST_REWARD = { treats: 2, coinsPerLv: 60 };
export const QUEST_BONUS_TREATS = 4;

export const PET_CD = 20000;        // 쓰다듬기 대기(ms)
export const PLAY_CD = 120000;      // 놀아주기 대기(ms)
export const BREED_MS = 8 * 60000;  // 인연 맺기 시간
export const BREED_COST = 3;        // 간식
export const BREED_LV = 3;          // 필요한 애정 레벨
export const STRAY_MIN = [4, 8];    // 길고양이가 찾아오는 간격(분)
