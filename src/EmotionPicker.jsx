import { useEffect, useRef, useState } from 'react';
import { css } from './css.js';
import { EMO_CATS, EMO_CARDS, emoCard } from './emotion.js';
import EmoCard, { BigCard } from './EmoCard.jsx';
import { loadEmoAssets } from './emoAssets.js';

// 플래너 상단 '감정 카드' → 큰 화면에서 카드 판을 보고 최대 3장 골라 기록
export default function EmotionPicker({ records, today, onAdd, onOpenLog }) {
  const [open, setOpen] = useState(false);
  // 고르던 카드·이유·답은 창을 닫거나 기록 화면으로 가도 남겨 두고, 다시 열면 이어서 씀 (기록하면 비움)
  const draft = useRef({ picked: [], reason: '', ans: {} });
  const todayCards = (records || []).filter(r => r.date === today).flatMap(r => r.cards);
  useEffect(() => { loadEmoAssets(); }, []);
  return (<>
    <button onClick={() => setOpen(true)} aria-haspopup="dialog"
      style={css(`display: flex; align-items: center; gap: 7px; border: 0; border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 800; background: #fff; color: #1F2328; min-height: 36px; cursor: pointer; font-family: inherit`)}>
      감정 카드
    </button>
    {open && <Board today={today} todaysCount={(records || []).filter(r => r.date === today).length} close={() => setOpen(false)} onAdd={onAdd} draft={draft}
      openLog={onOpenLog ? () => { setOpen(false); onOpenLog(); } : null} />}
  </>);
}

function Board({ today, todaysCount, close, onAdd, draft, openLog }) {
  const [picked, setPicked] = useState(() => draft.current.picked);
  const [cur, setCur] = useState(null);
  const [back, setBack] = useState(false);
  const [reason, setReason] = useState(() => draft.current.reason);
  const [ans, setAns] = useState(() => draft.current.ans);
  useEffect(() => { draft.current = { picked, reason, ans }; }, [picked, reason, ans]);
  const [msg, setMsg] = useState('');
  const [vw, setVw] = useState(window.innerWidth);
  const [bs, setBs] = useState({ w: 900, h: 700 });
  const boardRef = useRef(null);
  useEffect(() => { const r = () => setVw(window.innerWidth); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);
  useEffect(() => { const el = boardRef.current; if (!el || !window.ResizeObserver) return; const ro = new ResizeObserver(() => setBs({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  const show = n => { setCur(n); setBack(false); };
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') { if (cur) setCur(null); else close(); } else if (cur && e.key === 'ArrowLeft' && cur > 1) show(cur - 1); else if (cur && e.key === 'ArrowRight' && cur < 60) show(cur + 1); };
    window.addEventListener('keydown', k); const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = o; };
  }, [cur]);
  const mob = vw < 900;
  const take = () => {
    if (!cur) return;
    if (picked.includes(cur)) { setPicked(picked.filter(x => x !== cur)); return; }
    if (picked.length >= 3) { setMsg('카드는 3장까지 고를 수 있어요. 먼저 하나를 빼 주세요.'); return; }
    setPicked([...picked, cur]); setMsg(''); setCur(null);
  };
  const save = () => {
    if (!picked.length) { setMsg('감정 카드를 한 장 이상 골라 주세요.'); return; }
    const a = {}; picked.forEach(n => { const v = (ans[n] || '').trim(); if (v) a[n] = v; });
    onAdd({ date: today, cards: picked.slice(), reason: reason.trim(), answers: a, at: Date.now() });
    setPicked([]); setReason(''); setAns({}); draft.current = { picked: [], reason: '', ans: {} };
    close();
  };
  const sc = Math.max(0.3, Math.min((bs.w - 36 - 18) / 984, 1.25));
  const [, m, d] = today.split('-').map(Number);
  const bigW = mob ? Math.min(vw - 110, 340) : Math.max(260, Math.min(380, Math.floor((bs.h - 140) * 0.66)));
  const arw = dis => css(`width: 40px; height: 64px; border: 1px solid #D5D8DD; border-radius: 6px; background: #fff; font-size: 18px; cursor: pointer; opacity: ${dis ? 0.3 : 1}; flex: none`);

  return (
    <div onClick={close} style={css(`position: fixed; inset: 0; z-index: 80; background: rgba(31,35,40,0.45); display: flex; align-items: center; justify-content: center; padding: ${mob ? 0 : 20}px`)}>
      <div role="dialog" aria-label="감정 카드 고르기" onClick={e => e.stopPropagation()}
        style={css(`width: ${mob ? '100%' : 'min(1500px, 100%)'}; height: ${mob ? '100%' : 'min(960px, 100%)'}; background: #fff; border-radius: ${mob ? 0 : 20}px; box-shadow: 0 20px 50px rgba(31,35,40,0.3); display: flex; flex-direction: column; overflow: hidden; font-family: 'SUIT', sans-serif; color: #1F2328`)}>
        <div style={css(`display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 22px; border-bottom: 1.5px solid #1F2328; flex: none`)}>
          <div style={css(`display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap`)}>
            <b style={css(`font-size: 22px; font-weight: 900; letter-spacing: -0.5px`)}>오늘의 감정카드</b>
            <span style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>{m}.{d} · 카드를 눌러 크게 보고 최대 3장 골라요{todaysCount ? ' · 오늘 ' + todaysCount + '번 기록함' : ''}</span>
          </div>
          <div style={css(`display: flex; align-items: center; gap: 6px; flex: none`)}>
            {openLog && <button onClick={openLog} title={picked.length || reason.trim() ? '고르던 카드는 다시 열면 그대로 있어요' : undefined}
              style={css(`border: 1px solid #1F2328; background: #fff; border-radius: 999px; padding: 0 14px; min-height: 36px; font-family: inherit; font-size: 13px; font-weight: 800; color: #1F2328; cursor: pointer; white-space: nowrap`)}>기록 보기</button>}
            <button onClick={close} aria-label="닫기" style={css(`border: 0; background: transparent; font-size: 28px; line-height: 1; width: 40px; height: 40px; cursor: pointer; color: #59616B; padding: 0`)}>×</button>
          </div>
        </div>

        <div style={css(`flex: 1; min-height: 0; display: flex; flex-direction: ${mob ? 'column' : 'row'}; overflow: ${mob ? 'auto' : 'hidden'}`)}>
          <div style={css(`position: relative; flex: 1; min-width: 0; min-height: ${mob ? 'auto' : '0'}`)}>
          <div ref={boardRef} style={css(`${mob ? '' : 'position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden;'} background-color: #FAFAF8; background-image: radial-gradient(#E3E6EA 1px, transparent 1px); background-size: 16px 16px; padding: 18px; box-sizing: border-box`)}>
            <div style={css(`width: ${984 * sc}px; height: ${1192 * sc}px; margin: 0 auto`)}>
              <div style={css(`width: 984px; transform: scale(${sc}); transform-origin: 0 0`)}>
                {EMO_CATS.map(c => (
                  <div key={c.id} style={css(`display: flex; gap: 8px; margin-bottom: 8px`)}>
                    <div style={css(`width: 48px; flex: none; border-radius: 6px; display: flex; align-items: center; justify-content: center; writing-mode: vertical-rl; font-size: 15px; font-weight: 700; letter-spacing: .08em; background: ${c.c}; color: ${c.t}`)}>{c.ko}</div>
                    <div style={css(`display: flex; gap: 8px`)}>
                      {EMO_CARDS.filter(k => k.cat === c).map(k => <EmoCard key={k.n} n={k.n} size="board" on={cur === k.n} sel={picked.includes(k.n)} onClick={() => show(k.n)} />)}
                    </div>
                  </div>))}
              </div>
            </div>
          </div>
            {cur && (
              <div onClick={() => setCur(null)} style={css(`position: ${mob ? 'fixed' : 'absolute'}; inset: 0; z-index: 5; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 20px; background: rgba(250,250,248,0.88); backdrop-filter: blur(2px)`)}>
                <div onClick={e => e.stopPropagation()} style={css(`display: flex; align-items: center; gap: 12px`)}>
                  <button onClick={() => cur > 1 && show(cur - 1)} disabled={cur === 1} aria-label="이전 카드" style={arw(cur === 1)}>‹</button>
                  <BigCard n={cur} back={back} onFlip={() => setBack(!back)} w={bigW} />
                  <button onClick={() => cur < 60 && show(cur + 1)} disabled={cur === 60} aria-label="다음 카드" style={arw(cur === 60)}>›</button>
                </div>
                <div onClick={e => e.stopPropagation()} style={css(`display: flex; gap: 8px; width: ${bigW}px`)}>
                  <button onClick={() => setBack(!back)} style={css(`flex: 1; min-height: 46px; border: 1px solid #1F2328; background: #fff; border-radius: 10px; font-family: inherit; font-size: 14px; font-weight: 800; cursor: pointer`)}>{back ? '앞면 보기' : '뒷면 보기'}</button>
                  <button onClick={take} style={css(`flex: 1; min-height: 46px; border: 0; background: ${picked.includes(cur) ? '#59616B' : '#1F2328'}; color: #fff; border-radius: 10px; font-family: inherit; font-size: 14px; font-weight: 900; cursor: pointer`)}>{picked.includes(cur) ? '선택 취소' : '이 카드 고르기'}</button>
                </div>
                {msg && <div style={css(`font-size: 13px; font-weight: 800; color: #D6304A`)}>{msg}</div>}
                <button onClick={() => setCur(null)} aria-label="크게 보기 닫기" style={css(`position: absolute; top: 12px; right: 12px; width: 40px; height: 40px; border: 1px solid #D5D8DD; border-radius: 6px; background: #fff; font-size: 18px; cursor: pointer`)}>×</button>
              </div>
            )}
          </div>

          <div style={css(`flex: none; width: ${mob ? 'auto' : '360px'}; border-left: ${mob ? 0 : '1.5px solid #1F2328'}; border-top: ${mob ? '1.5px solid #1F2328' : 0}; display: flex; flex-direction: column; ${mob ? '' : 'overflow-y: auto;'}`)}>
            <Field label="고른 카드">
              {picked.length ? <div style={css(`display: flex; gap: 10px; flex-wrap: wrap`)}>{picked.map(n => (
                <div key={n} style={css(`position: relative`)}><EmoCard n={n} size="board" w={74} />
                  <button onClick={() => setPicked(picked.filter(x => x !== n))} aria-label={emoCard(n).ko + ' 빼기'} style={css(`position: absolute; top: -6px; right: -6px; width: 20px; height: 20px; border-radius: 999px; border: 2px solid #fff; background: #1F2328; color: #fff; font-size: 10px; line-height: 1; padding: 0; cursor: pointer`)}>✕</button></div>))}</div>
                : <div style={css(`font-size: 13px; font-weight: 700; color: #8A929C; padding: 2px 0`)}>왼쪽 카드를 눌러 골라요 (최대 3장)</div>}
            </Field>
            <Field label="이유">
              <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={1000} rows={3} placeholder="왜 이런 마음이 들었나요?"
                style={css(`width: 100%; box-sizing: border-box; border: 0; padding: 0; font-family: inherit; font-size: 14px; font-weight: 600; line-height: 1.6; resize: vertical; outline: none; background: transparent`)} />
            </Field>
            <Field label="코칭 질문" grow>
              {picked.length ? picked.map(n => (
                <div key={n} style={css(`margin-bottom: 12px`)}>
                  <div style={css(`font-size: 13px; font-weight: 800; line-height: 1.5`)}><span style={css(`display: inline-block; width: 8px; height: 8px; border-radius: 999px; background: ${emoCard(n).cat.c}; margin-right: 6px`)} />{emoCard(n).q}</div>
                  <textarea value={ans[n] || ''} onChange={e => setAns({ ...ans, [n]: e.target.value })} maxLength={1000} rows={2} placeholder="생각을 적어 보세요 (선택)"
                    style={css(`display: block; width: 100%; box-sizing: border-box; margin-top: 6px; border: 1px solid #E3E6EA; border-radius: 8px; padding: 8px 10px; font-family: inherit; font-size: 13px; font-weight: 600; resize: vertical`)} />
                </div>)) : <div style={css(`font-size: 13px; font-weight: 700; color: #8A929C`)}>카드를 고르면 코칭 질문이 여기에 보여요</div>}
            </Field>
            <div style={css(`padding: 14px 20px 18px; border-top: 1px solid #E3E6EA; flex: none`)}>
              {msg && !cur && <div style={css(`font-size: 12.5px; font-weight: 800; color: #D6304A; margin-bottom: 8px`)}>{msg}</div>}
              <button onClick={save} style={css(`width: 100%; min-height: 50px; border: 0; border-radius: 12px; background: ${picked.length ? '#1F2328' : '#E3E6EA'}; color: ${picked.length ? '#fff' : '#8A929C'}; font-family: inherit; font-size: 15px; font-weight: 900; cursor: pointer`)}>감정 기록하기</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, grow }) {
  return (
    <div style={css(`display: flex; gap: 14px; padding: 14px 20px; border-bottom: 1px solid #E3E6EA; ${grow ? 'flex: 1 0 auto;' : ''}`)}>
      <div style={css(`flex: 0 0 56px; font-size: 12px; font-weight: 900; color: #59616B; padding-top: 2px`)}>{label}</div>
      <div style={css(`flex: 1; min-width: 0`)}>{children}</div>
    </div>);
}
