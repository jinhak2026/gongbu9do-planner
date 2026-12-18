// 감정카드 그림: 플래너에 함께 들어 있는 파일 (public/emotion/01~60.webp, 원래 감정카드 사이트 그림)
const IMGS = Array.from({ length: 60 }, (_, i) => './emotion/' + String(i + 1).padStart(2, '0') + '.webp');
export function loadEmoAssets() { return Promise.resolve(IMGS); }
export function useEmoImgs() { return IMGS; }
