// 개발용 주소 옵션(?demo, ?hour, ?open ...)은 내 PC에서 띄운 개발 서버에서만 켭니다.
// 배포된 주소(Vercel 등)에서는 주소 뒤에 무엇을 붙여도 보통 게임으로만 열립니다.
const host = typeof location !== 'undefined' ? location.hostname : '';
export const DEV = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
export const qs = new URLSearchParams(DEV && typeof location !== 'undefined' ? location.search : '');
