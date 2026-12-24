import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { css } from './css.js';

// 문제집 계산기: 범위·기간·공부 요일로 하루 분량을 나누고, 반영하면 그 날짜들에 할 일로 등록
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const DOWS = [[1, '월'], [2, '화'], [3, '수'], [4, '목'], [5, '금'], [6, '토'], [0, '일']];
const DOWN = ['일', '월', '화', '수', '목', '금', '토'];
// 주 N일일 때 고르게 펼친 요일
const SPREAD = { 1: [3], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
const md = k => { const d = parse(k); return (d.getMonth() + 1) + '.' + d.getDate() + '(' + DOWN[d.getDay()] + ')'; };

const INK = '#1F2328', SUB = '#59616B', LINE = '#E3E6EA', RED = '#D6304A';
const field = `width: 100%; box-sizing: border-box; border: 1px solid #D5D8DD; border-radius: 10px; padding: 6px 10px; font-size: 14px; font-family: inherit; color: ${INK}; background: #fff; min-height: 35px`;
const label = `font-size: 12px; font-weight: 800; color: ${SUB}; margin-bottom: 4px; display: block`;
const chip = on => `border: 1px solid ${on ? INK : '#D5D8DD'}; background: ${on ? INK : '#fff'}; color: ${on ? '#fff' : INK}; border-radius: 999px; padding: 5px 0; font-size: 13px; font-weight: 800; min-height: 32px; cursor: pointer; font-family: inherit`;

// 문제집마다 나누는 단위가 달라서 고를 수 있게: 쪽 / Day / 단원 / 강
export const UNITS = {
  page: { l: '쪽', warn: 40, range: (a, b) => `p.${a}${b > a ? '–' + b : ''}` },
  day: { l: 'Day', warn: 0, range: (a, b) => `Day ${a}${b > a ? '–' + b : ''}` },
  unit: { l: '단원', warn: 0, range: (a, b) => `${a}${b > a ? '–' + b : ''}단원` },
  lec: { l: '강', warn: 0, range: (a, b) => `${a}${b > a ? '–' + b : ''}강` }
};
const cnt = (u, n) => (u === 'day' ? n + ' Day' : n + UNITS[u].l);

export function planBook({ from, to, start, end, dows, spread }) {
  const a = parseInt(from, 10), b = parseInt(to, 10);
  if (!(a > 0) || !(b >= a)) return { err: '시작과 끝 번호를 확인해 주세요' };
  if (!start || !end || end < start) return { err: '끝나는 날짜가 시작 날짜보다 뒤여야 해요' };
  if (!dows.length) return { err: '공부할 요일을 하루 이상 골라 주세요' };
  let days = [];
  for (let k = start; k <= end && days.length < 400; k = shift(k, 1)) if (dows.includes(parse(k).getDay())) days.push(k);
  if (!days.length) return { err: '기간 안에 고른 요일이 없어요' };
  const total = b - a + 1;
  // 하루 1단위 미만이 되지 않게. 쪽은 앞에서부터, 단원·강처럼 개수가 적은 단위는 기간 안에 고르게 띄움
  if (total < days.length) days = spread ? Array.from({ length: total }, (_, i) => days[Math.floor(i * days.length / total)]) : days.slice(0, total);
  const n = days.length, base = Math.floor(total / n), extra = total % n;
  let p = a;
  const rows = days.map((d, i) => { const c = base + (i < extra ? 1 : 0); const r = { date: d, from: p, to: p + c - 1, pages: c }; p += c; return r; });
  return { rows, total, n, min: base, max: base + (extra ? 1 : 0) };
}

export default function BookCalc({ subjects, today, onApply, onUndo }) {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1800);
  const [open, setOpenRaw] = useState(() => { try { return localStorage.getItem('g9.bookcalc.open') === '1'; } catch (e) { return false; } });
  const setOpen = v => { setOpenRaw(v); try { localStorage.setItem('g9.bookcalc.open', v ? '1' : '0'); } catch (e) {} };
  const [s, setS] = useState(subjects[1] ? subjects[1].k : subjects[0].k);
  const [title, setTitle] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [unit, setUnit] = useState('page');
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(shift(today, 13));
  const [mode, setMode] = useState('dow');
  const [dows, setDows] = useState([1, 2, 3, 4, 5]);
  const [perWeek, setPerWeek] = useState(5);
  const [done, setDone] = useState(null); // { batch, n }
  useEffect(() => { const f = () => setWide(window.innerWidth >= 1800); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  useEffect(() => { setDone(null); }, [s, title, unit, from, to, start, end, mode, dows, perWeek]);
  // 같은 플래너 안에서 첫 번째 큰 카드의 위치를 재서 윗변을 맞춤 (탭마다 달라짐)
  const dockRef = useRef(null); const [geo, setGeo] = useState({ top: 0, h: 0 }); const top = geo.top;
  useLayoutEffect(() => {
    const el = dockRef.current; if (!el) return;
    const box = el.parentElement; let raf = 0;
    const measure = () => {
      const c = box.querySelector('[data-bc-top]'); const r = c ? c.getBoundingClientRect() : null;
      const t = r ? Math.round(r.top - box.getBoundingClientRect().top) : 0, h = r ? Math.round(r.height) : 0;
      setGeo(g => (Math.abs(g.top - t) > 2 || Math.abs(g.h - h) > 2 ? { top: t, h } : g));
    };
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    measure();
    const ro = new ResizeObserver(later); ro.observe(box);
    const mo = new MutationObserver(later); mo.observe(box, { childList: true });
    return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, [wide, open]);

  const useDows = mode === 'dow' ? dows : SPREAD[perWeek];
  const plan = useMemo(() => (from === '' || to === '' ? null : planBook({ from, to, start, end, dows: useDows, spread: unit !== 'page' })), [from, to, start, end, unit, useDows.join()]);
  const subj = subjects.find(x => x.k === s);
  const name = title.trim() || (subj.name + ' 문제집');
  const U = UNITS[unit]; const warn = !!(plan && !plan.err && U.warn && plan.max > U.warn);
  const toggleDow = d => setDows(ds => ds.includes(d) ? ds.filter(x => x !== d) : [...ds, d]);

  const apply = () => {
    if (!plan || plan.err) return;
    const batch = 'bk' + Date.now();
    onApply(plan.rows.map((r, i) => ({ id: Date.now() + i, date: r.date, s, text: `${name} ${U.range(r.from, r.to)}`, min: 0, done: false, calc: batch })));
    setDone({ batch, n: plan.rows.length, first: plan.rows[0].date, last: plan.rows[plan.rows.length - 1].date });
  };

  const body = (
    <div className="bc-body" style={css(`display: flex; flex-direction: column; gap: 11px; flex: 1 1 auto; min-height: 0`)}>
      <div>
        <span style={css(label)}>과목</span>
        <div style={css(`display: grid; grid-template-columns: repeat(${subjects.length}, 1fr); gap: 5px`)}>
          {subjects.map(x => (
            <button key={x.k} onClick={() => setS(x.k)} aria-pressed={s === x.k} aria-label={x.name} title={x.name}
              style={css(`border: 2px solid ${s === x.k ? INK : 'transparent'}; background: ${x.color}; color: ${INK}; border-radius: 8px; padding: 0; font-size: 13px; font-weight: 900; min-height: 32px; cursor: pointer; font-family: inherit; white-space: nowrap`)}>{x.ab}</button>))}
        </div>
      </div>
      <label>
        <span style={css(label)}>문제집 이름</span>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder={subj.name + ' 문제집'} style={css(field)} />
      </label>
      <div>
        <div style={css(`display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px`)}>
          <span style={css(label + '; margin: 0')}>범위</span>
          <div role="radiogroup" aria-label="단위" style={css(`display: flex; background: #F1F2F4; border-radius: 999px; padding: 2px`)}>
            {Object.entries(UNITS).map(([k, u]) => (
              <button key={k} role="radio" aria-checked={unit === k} onClick={() => setUnit(k)}
                style={css(`border: 0; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 800; font-family: inherit; cursor: pointer; background: ${unit === k ? '#fff' : 'transparent'}; color: ${unit === k ? INK : SUB}; box-shadow: ${unit === k ? '0 1px 3px rgba(0,0,0,.12)' : 'none'}`)}>{u.l}</button>))}
          </div>
        </div>
        <div style={css(`display: flex; align-items: center; gap: 6px`)}>
          {unit === 'day' && <span style={css(`font-size: 13px; font-weight: 800; color: ${SUB}`)}>Day</span>}
          <input aria-label={'시작 ' + U.l} inputMode="numeric" value={from} onChange={e => setFrom(e.target.value.replace(/\D/g, ''))} placeholder="시작" style={css(field)} />
          <span style={css(`color: ${SUB}; font-weight: 800`)}>~</span>
          <input aria-label={'끝 ' + U.l} inputMode="numeric" value={to} onChange={e => setTo(e.target.value.replace(/\D/g, ''))} placeholder="끝" style={css(field)} />
          {unit !== 'day' && <span style={css(`font-size: 13px; font-weight: 800; color: ${SUB}; white-space: nowrap`)}>{U.l}</span>}
        </div>
      </div>
      <div>
        <span style={css(label)}>기간</span>
        <div style={css(`display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 5px 8px`)}>
          <span style={css(`font-size: 12px; font-weight: 800; color: ${SUB}`)}>시작</span>
          <input aria-label="시작 날짜" type="date" value={start} onChange={e => setStart(e.target.value)} style={css(field + '; min-width: 0; padding: 5px 8px; font-size: 13px')} />
          <span style={css(`font-size: 12px; font-weight: 800; color: ${SUB}`)}>끝</span>
          <input aria-label="끝나는 날짜" type="date" value={end} min={start} onChange={e => setEnd(e.target.value)} style={css(field + '; min-width: 0; padding: 5px 8px; font-size: 13px')} />
        </div>
        <div style={css(`display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-top: 5px`)}>
          {[[1, '1주'], [2, '2주'], [4, '4주'], [8, '8주']].map(([w, l]) => {
            const k = shift(start, w * 7 - 1);
            return <button key={w} onClick={() => setEnd(k)} style={css(chip(end === k) + '; font-size: 12px; min-height: 28px; padding: 3px 0')}>{l}</button>; })}
        </div>
      </div>
      <div>
        <div style={css(`display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px`)}>
          <span style={css(label + '; margin: 0')}>공부하는 날</span>
          <div role="tablist" style={css(`display: flex; background: #F1F2F4; border-radius: 999px; padding: 2px`)}>
            {[['dow', '요일 고르기'], ['count', '주 며칠']].map(([m, l]) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                style={css(`border: 0; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 800; font-family: inherit; cursor: pointer; background: ${mode === m ? '#fff' : 'transparent'}; color: ${mode === m ? INK : SUB}; box-shadow: ${mode === m ? '0 1px 3px rgba(0,0,0,.12)' : 'none'}`)}>{l}</button>))}
          </div>
        </div>
        {mode === 'dow' ? (
          <div style={css(`display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px`)}>
            {DOWS.map(([d, l]) => <button key={d} aria-pressed={dows.includes(d)} onClick={() => toggleDow(d)} style={css(chip(dows.includes(d)) + (d === 0 || d === 6 ? `; color: ${dows.includes(d) ? '#fff' : RED}` : ''))}>{l}</button>)}
          </div>
        ) : (<>
          <div style={css(`display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px`)}>
            {[1, 2, 3, 4, 5, 6, 7].map(n => <button key={n} aria-pressed={perWeek === n} onClick={() => setPerWeek(n)} style={css(chip(perWeek === n))}>{n}</button>)}
          </div>
          <div style={css(`font-size: 12px; color: ${SUB}; margin-top: 5px; font-weight: 700`)}>일주일에 {perWeek}일 · {SPREAD[perWeek].slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DOWN[d]).join('·')}</div>
        </>)}
      </div>

      {plan && <div className="bc-res" style={css(`border-top: 1px solid ${LINE}; padding-top: 11px; flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column`)} aria-live="polite">
        {plan.err ? <div style={css(`font-size: 13px; color: ${RED}; font-weight: 800`)}>{plan.err}</div>
        : (<>
          <div style={css(`display: flex; align-items: baseline; gap: 6px`)}>
            <span style={css(`font-size: 13px; font-weight: 800; color: ${SUB}`)}>한 번에</span>
            <span style={css(`font-size: 26px; line-height: 1.15; font-weight: 900; letter-spacing: -1px; color: ${warn ? RED : INK}; font-variant-numeric: tabular-nums`)}>{plan.min === plan.max ? plan.max : plan.min + '~' + plan.max}</span>
            <span style={css(`font-size: 15px; font-weight: 900`)}>{U.l}</span>
          </div>
          <div style={css(`font-size: 12px; color: ${SUB}; font-weight: 700; margin-top: 2px`)}>총 {cnt(unit, plan.total)} · 공부하는 날 {plan.n}일 · {md(plan.rows[plan.n - 1].date)} 끝</div>
          {warn && <div style={css(`font-size: 12px; color: ${RED}; font-weight: 800; margin-top: 6px`)}>하루 분량이 많아요. 기간을 늘리거나 공부하는 날을 더 골라 보세요.</div>}
          <div style={css(`margin-top: 8px; flex: 0 1 auto; min-height: 62px; overflow-y: auto; border: 1px solid ${LINE}; border-radius: 10px`)}>
            {plan.rows.map((r, i) => (
              <div key={r.date} style={css(`display: flex; justify-content: space-between; gap: 8px; padding: 6px 10px; font-size: 12px; font-weight: 700; ${i ? `border-top: 1px solid ${LINE}` : ''}`)}>
                <span style={css(`color: ${SUB}`)}>{md(r.date)}</span>
                <span style={css(`font-variant-numeric: tabular-nums`)}>{U.range(r.from, r.to)}{(unit === 'page' || r.pages > 1) && <> <span style={css(`color: ${SUB}`)}>({cnt(unit, r.pages)})</span></>}</span>
              </div>))}
          </div>
          <div style={css(`flex: 1 1 0; min-height: 0`)} />
          {done ? (
            <div style={css(`margin-top: 10px; flex: none; background: #F5F6F8; border-radius: 10px; padding: 10px 12px; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: space-between; gap: 8px`)} role="status">
              <span>{done.n}일에 등록했어요</span>
              <button onClick={() => { onUndo(done.batch); setDone(null); }} style={css(`border: 1px solid #D5D8DD; background: #fff; border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 800; cursor: pointer; font-family: inherit; min-height: 30px`)}>되돌리기</button>
            </div>
          ) : (
            <button onClick={apply} style={css(`margin-top: 10px; flex: none; width: 100%; border: 0; border-radius: 12px; background: ${INK}; color: #fff; padding: 10px; font-size: 14px; font-weight: 900; cursor: pointer; font-family: inherit; min-height: 44px`)}>플래너에 {plan.n}일 등록</button>
          )}
        </>)}
      </div>}
    </div>
  );

  const head = (close) => (
    <div style={css(`display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; flex: none`)}>
      <div style={css(`font-size: 16px; font-weight: 900`)}>문제집 계산기</div>
      {close && <button onClick={close} aria-label="접기" title="접기" style={css(`border: 0; background: #F1F2F4; height: 32px; border-radius: 999px; padding: 0 12px; font-size: 12px; font-weight: 800; color: ${INK}; cursor: pointer; font-family: inherit; flex: none; display: flex; align-items: center; gap: 4px`)}>접기<span aria-hidden="true" style={css(`font-size: 10px`)}>▲</span></button>}
    </div>
  );

  // 넓은 화면: 플래너 오른쪽 바깥에 붙이고, 윗변을 플래너 큰 카드 윗변에 맞춤 (스크롤하면 따라옴)
  const dock = inner => (
    <div ref={dockRef} style={css(`position: absolute; top: ${top}px; bottom: 0; left: calc(100% + 16px); width: min(300px, calc(50vw - 652px)); pointer-events: none`)}>
      <div style={css(`position: sticky; top: 20px; pointer-events: auto`)}>{inner}</div>
    </div>);
  if (wide && !open) return dock(
    <button onClick={() => setOpen(true)} aria-label="문제집 계산기 열기"
      style={css(`border: 0; background: #fff; color: ${INK}; border-radius: 999px; padding: 0 16px; height: 42px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: 'SUIT', system-ui, sans-serif; box-shadow: 0 6px 18px rgba(31,35,40,.10); display: flex; align-items: center; gap: 6px`)}>
      문제집 계산기<span aria-hidden="true" style={css(`color: ${SUB}; font-size: 11px`)}>▼</span>
    </button>);
  if (wide) return dock(
    <aside aria-label="문제집 계산기" className="bc-drop" style={css(`height: ${geo.h ? `min(${geo.h}px, calc(100vh - 40px))` : 'auto'}; max-height: calc(100vh - 40px); display: flex; flex-direction: column; overflow-y: auto; background: #fff; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 18px 20px; box-sizing: border-box; font-family: 'SUIT', system-ui, sans-serif; color: ${INK}`)}>
      {head(() => setOpen(false))}{body}
    </aside>);

  return (<>
    {!open && (
      <button onClick={() => setOpen(true)} aria-label="문제집 계산기 열기"
        style={css(`position: fixed; right: 0; top: 50%; transform: translateY(-50%); z-index: 40; border: 0; background: ${INK}; color: #fff; border-radius: 12px 0 0 12px; padding: 14px 9px; font-size: 13px; font-weight: 800; writing-mode: vertical-rl; letter-spacing: 1px; cursor: pointer; font-family: 'SUIT', system-ui, sans-serif; box-shadow: 0 6px 18px rgba(31,35,40,.18)`)}>문제집 계산기</button>)}
    {open && (<>
      <div onClick={() => setOpen(false)} style={css(`position: fixed; inset: 0; background: rgba(31,35,40,.25); z-index: 70`)} />
      <aside role="dialog" aria-label="문제집 계산기" style={css(`position: fixed; top: 0; right: 0; bottom: 0; width: min(340px, 100vw); display: flex; flex-direction: column; overflow-y: auto; background: #fff; padding: 20px; box-sizing: border-box; z-index: 71; box-shadow: -10px 0 30px rgba(31,35,40,.15); font-family: 'SUIT', system-ui, sans-serif; color: ${INK}`)}>
        {head(() => setOpen(false))}{body}
      </aside>
    </>)}
  </>);
}
