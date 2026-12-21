// 감정카드 그림: 플래너에 함께 들어 있는 파일 (public/emotion/01~60.webp, 원래 감정카드 사이트 그림)
// 오프라인 HTML 한 파일 버전에서는 그림이 window.__G9_EMO 에 들어 있어요.
const IMGS = Array.from({ length: 60 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return (typeof window !== 'undefined' && window.__G9_EMO && window.__G9_EMO[n]) || './emotion/' + n + '.webp'; });
export function loadEmoAssets() { return Promise.resolve(IMGS); }
export function useEmoImgs() { return IMGS; }
