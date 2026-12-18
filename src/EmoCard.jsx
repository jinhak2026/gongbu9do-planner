import { css } from './css.js';
import { emoCard } from './emotion.js';
import { useEmoImgs } from './emoAssets.js';

const JUA = "Jua, 'SUIT', sans-serif", GD = "'Gowun Dodum', 'SUIT', sans-serif";
// 원래 감정카드 모양: 분류 색 테두리 + 흰 면 + 번호·이름·영문·그림
// size: 'board'(판 위) | 'mini'(작게) | 'big'(크게 보기 앞면)
export default function EmoCard({ n, size = 'mini', w, on, sel, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  const k = emoCard(n); const imgs = useEmoImgs(); const img = imgs[n - 1];
  if (size === 'mini') {
    return (
      <div title={k.ko} style={css(`flex: none; width: 74px; border-radius: 8px; padding: 3px; background: ${k.cat.c}; box-sizing: border-box; zoom: ${(w || 74) / 74}`)}>
        <div style={css(`background: #fff; border-radius: 6px; padding: 3px; text-align: center; color: #2a2626`)}>
          {img ? <img src={img} alt="" style={css(`width: 48px; height: 48px; display: block; margin: 0 auto`)} /> : <div style={css(`height: 48px`)} />}
          <span style={css(`font-family: ${JUA}; font-size: 12px; white-space: nowrap; letter-spacing: -0.03em; display: block; line-height: 1.1`)}>{k.ko}</span>
        </div>
      </div>);
  }
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} aria-label={String(n).padStart(2, '0') + '번 ' + k.ko} aria-pressed={onClick ? !!sel : undefined}
      style={css(`position: relative; flex: none; width: 96px; box-sizing: border-box; border-radius: 10px; padding: 5px; border: 0; background: ${k.cat.c}; cursor: ${onClick ? 'pointer' : 'default'}; text-align: left; display: block; box-shadow: ${on ? '0 0 0 3px #fff, 0 0 0 5px #1c1c1c' : 'none'}; font-family: ${GD}; zoom: ${w ? w / 96 : 1}`)}>
      <div style={css(`background: #fff; border-radius: 7px; height: 132px; padding: 5px 6px; box-sizing: border-box; display: flex; flex-direction: column; color: #2a2626`)}>
        <span style={css(`font-size: 10px; color: #8a8380`)}>{String(n).padStart(2, '0')}</span>
        <span style={css(`font-family: ${JUA}; font-size: 15px; line-height: 1.1; text-align: center`)}>{k.ko}</span>
        <span style={css(`font-size: 9px; color: #8a8380; text-align: center; line-height: 1.2; margin-top: 1px`)}>{k.en}</span>
        {img ? <img src={img} alt="" loading="lazy" style={css(`width: 72px; height: 72px; margin: auto auto 0; display: block; pointer-events: none`)} /> : <div style={css(`margin-top: auto; height: 72px`)} />}
      </div>
      {sel && <span style={css(`position: absolute; right: -4px; top: -4px; width: 22px; height: 22px; border-radius: 50%; background: #1c1c1c; color: #fff; font-size: 13px; display: grid; place-items: center; border: 2px solid #fff; box-sizing: border-box; font-family: 'SUIT', sans-serif`)}>✓</span>}
    </Tag>);
}

// 크게 보기 (앞면: 그림 / 뒷면: 뜻 + 코칭 질문)
export function BigCard({ n, back, onFlip, w = 300 }) {
  const k = emoCard(n); const imgs = useEmoImgs(); const img = imgs[n - 1]; const H = Math.round(w / 0.66);
  const face = `position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; border-radius: 18px; padding: 10px; cursor: pointer; box-shadow: 0 18px 40px rgba(0,0,0,.18); background: ${k.cat.c}`;
  const inner = `background: #fff; color: #2a2626; border-radius: 11px; height: 100%; display: flex; flex-direction: column; padding: 14px 16px; gap: 4px; overflow: hidden; text-align: center; box-sizing: border-box; font-family: ${GD}`;
  const fn = <div style={css(`font-size: 13px; color: #8a8380; display: flex; justify-content: space-between; gap: 8px`)}><span>{String(n).padStart(2, '0')}</span><span>{k.cat.ko}</span></div>;
  return (
    <div onClick={onFlip} style={css(`position: relative; width: ${w}px; height: ${H}px; transform-style: preserve-3d; transition: transform .6s; transform: ${back ? 'rotateY(180deg)' : 'none'}`)}>
      <div style={css(face)}><div style={css(inner)}>{fn}
        <div style={css(`font-family: ${JUA}; font-size: ${w * 0.1}px; line-height: 1.15; margin-top: 2px; word-break: keep-all`)}>{k.ko}</div>
        <div style={css(`color: #8a8380; font-size: ${w * 0.045}px`)}>{k.en}</div>
        {img ? <img src={img} alt={k.ko + ' 카드 그림'} style={css(`flex: 1 1 0; min-height: 0; width: 100%; object-fit: contain; margin-top: 6px`)} /> : <div style={css(`flex: 1`)} />}
      </div></div>
      <div style={css(face + '; transform: rotateY(180deg)')}><div style={css(inner + '; justify-content: space-between; gap: 10px')}>{fn}
        <div><div style={css(`font-family: ${JUA}; font-size: ${w * 0.1}px; line-height: 1.15; word-break: keep-all`)}>{k.ko}</div><div style={css(`color: #8a8380; font-size: ${w * 0.045}px`)}>{k.en}</div></div>
        <p style={css(`font-size: ${w * 0.052}px; line-height: 1.55; margin: auto 0; word-break: keep-all`)}>{k.mean}</p>
        <div style={css(`border-radius: 10px; padding: 10px 12px; background: #f5f1ec; font-size: ${w * 0.048}px; line-height: 1.45; word-break: keep-all`)}><small style={css(`display: block; font-size: 12px; color: #8a8380`)}>코칭 질문</small>{k.q}</div>
      </div></div>
    </div>);
}
