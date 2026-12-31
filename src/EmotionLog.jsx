import { useEffect, useState } from 'react';
import { css } from './css.js';
import { EMO_CATS, emoCard } from './emotion.js';
import EmoCard from './EmoCard.jsx';

const pad = n => String(n).padStart(2, '0');
const WD = '일월화수목금토';

// 연간 탭: 감정 카드 기록 — 월 달력, 날짜를 누르면 그날 상세 팝업
export default function EmotionLog({ records, onRemove, today }) {
  const t = new Date(); const [ym, setYm] = useState([t.getFullYear(), t.getMonth() + 1]);
  const [day, setDay] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [y, m] = ym;
  const recs = records || [];
  const by = {}; recs.forEach(r => { (by[r.date] = by[r.date] || []).push(r); });
  const first = new Date(y, m - 1, 1).getDay(), nd = new Date(y, m, 0).getDate();
  const cells = []; for (let i = 0; i < first; i++) cells.push(null); for (let d = 1; d <= nd; d++) cells.push(d); while (cells.length % 7) cells.push(null);
  const move = d => { let [yy, mm] = ym; mm += d; if (mm < 1) { mm = 12; yy--; } if (mm > 12) { mm = 1; yy++; } setYm([yy, mm]); };
  const monthCount = recs.filter(r => r.date.startsWith(y + '-' + pad(m))).reduce((a, r) => a + r.cards.length, 0);

  return (
    <div id="emo-log" style={css(`background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 28px; display: flex; flex-direction: column; gap: 14px`)}>
      <div style={css(`display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; border-bottom: 1.5px solid #1F2328; padding-bottom: 12px`)}>
        <div style={css(`display: flex; align-items: baseline; gap: 10px`)}>
          <span style={css(`font-size: 28px; font-weight: 900; letter-spacing: -1px`)}>감정 카드</span>
          <span style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>{monthCount ? '이달 ' + monthCount + '장' : '이달 기록 없음'}</span>
        </div>
        <div style={css(`display: flex; align-items: center; gap: 4px`)}>
          <button aria-label="이전 달" onClick={() => move(-1)} style={css(`border: 0; background: transparent; width: 32px; height: 40px; font-size: 20px; font-weight: 700; color: #59616B; padding: 0; cursor: pointer`)}>&lt;</button>
          <b style={css(`font-size: 20px; font-weight: 900; min-width: 82px; text-align: center`)}>{y}.{pad(m)}</b>
          <button aria-label="다음 달" onClick={() => move(1)} style={css(`border: 0; background: transparent; width: 32px; height: 40px; font-size: 20px; font-weight: 700; color: #59616B; padding: 0; cursor: pointer`)}>&gt;</button>
        </div>
      </div>
      <div style={css(`display: grid; grid-template-columns: repeat(7, minmax(0, 1fr))`)}>
        {WD.split('').map((w, i) => <div key={w} style={css(`padding: 4px 6px 8px; font-size: 12px; font-weight: 900; color: ${i === 0 ? '#D6304A' : i === 6 ? '#1F5FBF' : '#59616B'}; border-bottom: 1px solid #E3E6EA`)}>{w}</div>)}
        {cells.map((d, i) => { const key = d && y + '-' + pad(m) + '-' + pad(d); const rs = (d && by[key]) || []; const cs = rs.flatMap(r => r.cards); const w = i % 7; const Tag = cs.length ? 'button' : 'div'; return (
          <Tag key={i} onClick={cs.length ? () => { setDay(key); setConfirm(null); } : undefined} aria-label={cs.length ? m + '월 ' + d + '일 감정 카드 ' + cs.length + '장 보기' : undefined}
            style={css(`min-height: 68px; padding: 6px; border: 0; border-bottom: 1px solid #E3E6EA; border-left: ${w ? '1px solid #F1F2F4' : '0'}; background: ${key === today ? '#F5F6F8' : 'transparent'}; text-align: left; font-family: inherit; cursor: ${cs.length ? 'pointer' : 'default'}; display: flex; flex-direction: column; align-items: flex-start`)}>
            {d && <span style={css(`font-size: 13px; font-weight: 800; color: ${w === 0 ? '#D6304A' : w === 6 ? '#1F5FBF' : '#1F2328'}`)}>{d}</span>}
            {cs.length > 0 && <span style={css(`display: flex; flex-wrap: wrap; gap: 3px; margin-top: 6px`)}>{cs.map((n, j) => <i key={j} style={css(`width: 9px; height: 9px; border-radius: 999px; background: ${emoCard(n).cat.c}`)} />)}</span>}
          </Tag>); })}
      </div>
      <div style={css(`display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 11.5px; font-weight: 700; color: #59616B`)}>
        {EMO_CATS.map(c => <span key={c.id} style={css(`display: flex; align-items: center; gap: 5px`)}><i style={css(`width: 8px; height: 8px; border-radius: 999px; background: ${c.c}`)} />{c.ko}</span>)}
      </div>
      {day && <DayPopup date={day} rs={(by[day] || []).slice().sort((a, b) => a.at - b.at)} close={() => setDay(null)} confirm={confirm} setConfirm={setConfirm}
        remove={at => { onRemove(at); setConfirm(null); if ((by[day] || []).length <= 1) setDay(null); }} />}
    </div>
  );
}

function DayPopup({ date, rs, close, confirm, setConfirm, remove }) {
  useEffect(() => { const k = e => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const [y, mo, dd] = date.split('-').map(Number); const w = WD[new Date(y, mo - 1, dd).getDay()];
  return (
    <div onClick={close} style={css(`position: fixed; inset: 0; z-index: 70; background: rgba(31,35,40,0.35); display: flex; align-items: center; justify-content: center; padding: 16px`)}>
      <div role="dialog" aria-label={mo + '월 ' + dd + '일 감정 카드'} onClick={e => e.stopPropagation()} style={css(`width: min(900px, 100%); max-height: calc(100vh - 32px); overflow-y: auto; background: #fff; border-radius: 18px; box-shadow: 0 16px 40px rgba(31,35,40,0.25); padding: 22px 22px 18px; box-sizing: border-box`)}>
        <div style={css(`display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #1F2328; padding-bottom: 10px`)}>
          <div><div style={css(`font-size: 24px; font-weight: 900; letter-spacing: -0.5px`)}>{mo}.{dd} <span style={css(`font-size: 15px; color: ${w === '일' ? '#D6304A' : w === '토' ? '#1F5FBF' : '#59616B'}`)}>{w}요일</span></div></div>
          <button onClick={close} aria-label="닫기" style={css(`border: 0; background: transparent; font-size: 24px; line-height: 1; width: 32px; height: 32px; cursor: pointer; color: #59616B; padding: 0`)}>×</button>
        </div>
        {rs.map(r => { const qa = r.cards.filter(n => r.answers && r.answers[n]); const tm = new Date(r.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); return (
          <div key={r.at} style={css(`padding: 14px 0; border-bottom: 1px solid #E3E6EA`)}>
            <div style={css(`display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px`)}>
              <span style={css(`font-size: 12px; font-weight: 700; color: #8A929C`)}>{tm}</span>
              <button onClick={() => confirm === r.at ? remove(r.at) : setConfirm(r.at)} style={css(`border: 0; background: ${confirm === r.at ? '#D6304A' : 'transparent'}; color: ${confirm === r.at ? '#fff' : '#8A929C'}; border-radius: 6px; padding: 4px 8px; font-family: inherit; font-size: 12px; font-weight: 800; cursor: pointer`)}>{confirm === r.at ? '한 번 더 눌러 삭제' : '삭제'}</button>
            </div>
            <div style={css(`display: flex; gap: 20px; flex-wrap: wrap; align-items: flex-start`)}>
              <div style={css(`display: flex; gap: 10px; flex: none`)}>{r.cards.map(n => <EmoCard key={n} n={n} size="board" />)}</div>
              <div style={css(`flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 8px`)}>
                <div style={css(`border-bottom: 1px solid #E3E6EA; padding-bottom: 8px`)}>
                  <div style={css(`font-size: 11.5px; font-weight: 900; color: #59616B; margin-bottom: 3px`)}>고른 이유</div>
                  <div style={css(`font-size: 14px; font-weight: 600; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: ${r.reason ? '#1F2328' : '#B7BDC5'}`)}>{r.reason || '적지 않았어요'}</div>
                </div>
                {qa.map(n => <div key={n} style={css(`background: #F5F6F8; border-radius: 8px; padding: 9px 11px; font-size: 13px; line-height: 1.55`)}><div style={css(`font-weight: 800; color: #59616B`)}><span style={css(`display: inline-block; width: 8px; height: 8px; border-radius: 999px; background: ${emoCard(n).cat.c}; margin-right: 6px`)} />{emoCard(n).q}</div><div style={css(`font-weight: 600; white-space: pre-wrap; word-break: break-word; margin-top: 2px`)}>{r.answers[n]}</div></div>)}
              </div>
            </div>
          </div>); })}
      </div>
    </div>
  );
}
