// 워크북에서 넣은 할 일과 시험을 플래너 기록(planners.data)에 합치는 규칙. supabase/workbook.sql 의 patch_plan 과 똑같이 움직여야 함.
// 할 일: tasks 에 wb 가 붙어 있으면 워크북에서 넣은 것 { k: 활동 칸, od: 넣은 날, n·lz·lc: 인강 }, 매주 고정은 { fx: 할 일, r: 요일(월 0), o: 원래 날 }
// 시험: events[날짜] 글에 이어 쓰고, 워크북이 넣은 것은 wbEv[날짜] = [{ k, s, t }] 에 따로 적어 둠
// 매주 고정: wbFix = { to: 여기까지 넣음, L: 요일마다 [{ t, s }] }
// patch = { del: [id], up: [할 일], ev: [{ x: '+'|'-', date, k, s, t }], fix }
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const wday = s => (parse(s).getDay() + 6) % 7;
const EMPTY = () => Array.from({ length: 7 }, () => []);
export const AHEAD = 27; // 오늘부터 4주치

export function applyPlan(data, p) {
  const out = { ...data }, del = new Set(p.del || []);
  let tasks = (data.tasks || []).filter(t => !(t.wb && del.has(t.id)));
  for (const u of p.up || []) {
    const i = tasks.findIndex(t => t.id === u.id);
    if (i >= 0) { if (tasks[i].wb) tasks = tasks.map((t, j) => (j === i ? { ...t, ...u } : t)); continue; }
    if (!u.date || !u.wb) continue; // 플래너에서 이미 지운 할 일은 다시 만들지 않음
    if (u.wb.fx && tasks.some(t => t.wb && t.wb.fx === u.wb.fx && t.wb.o === u.wb.o)) continue;
    tasks = [...tasks, u];
  }
  if ((p.del || []).length || (p.up || []).length) out.tasks = tasks;
  if ((p.ev || []).length) {
    const events = { ...data.events }, wbEv = { ...data.wbEv };
    for (const { x, date, k, s, t } of p.ev) {
      const list = wbEv[date] || [], had = list.some(e => e.k === k && e.t === t), parts = String(events[date] || '').split(', ').filter(Boolean);
      const rest = list.filter(e => !(e.k === k && e.t === t));
      if (x === '+') { wbEv[date] = [...rest, { k, s, t }]; if (!parts.includes(t)) events[date] = [...parts, t].join(', '); continue; }
      if (rest.length) wbEv[date] = rest; else delete wbEv[date];
      if (had && !rest.some(e => e.t === t)) { const left = parts.filter(q => q !== t).join(', '); if (left) events[date] = left; else delete events[date]; }
    }
    out.events = events; out.wbEv = wbEv;
  }
  if (p.fix) out.wbFix = p.fix;
  return out;
}

export const emptyPlan = p => !(p.del || []).length && !(p.up || []).length && !(p.ev || []).length && !p.fix;

// 아직 못 보낸 변경 a 뒤에 새 변경 b 를 이어 붙임
export function joinPlan(a, b) {
  const up = new Map((a.up || []).map(u => [u.id, u])), del = new Set(a.del || []);
  (b.del || []).forEach(id => { up.delete(id); del.add(id); });
  (b.up || []).forEach(u => up.set(u.id, { ...up.get(u.id), ...u })); // 지운 것을 되돌리면 지운 뒤에 다시 넣음
  const o = { del: [...del], up: [...up.values()], ev: [...(a.ev || []), ...(b.ev || [])] };
  const fix = b.fix || a.fix; if (fix) o.fix = fix;
  return o;
}

let seq = 0;
export const newId = () => Date.now() * 1000 + (seq = (seq + 1) % 1000);

// 매주 고정: 규칙이 바뀌었으면 오늘부터 고치고, 4주 앞까지 이어서 넣음. 지난 날과 완료한 것은 그대로 둠
export function fixPatch(data, rules, today = iso(new Date())) {
  const cur = data.wbFix || { to: shift(today, -1), L: EMPTY() }, L = rules || cur.L, end = shift(today, AHEAD);
  if (!L.flat().length && !cur.L.flat().length) return null;
  const same = JSON.stringify(L) === JSON.stringify(cur.L);
  if (same && cur.to >= shift(today, AHEAD - 6)) return null; // 날마다 저장하지 않고 일주일에 한 번쯤 이어 넣음
  const up = [], del = [], fresh = [];
  const mk = (date, r) => ({ id: newId(), date, s: r.s, text: r.t, min: 0, done: false, wb: { fx: r.t, r: wday(date), o: date } });
  const live = (data.tasks || []).filter(t => t.wb && t.wb.fx && !t.done && t.date >= today);
  for (let r = 0; r < 7 && !same; r++) {
    const a = cur.L[r], b = L[r], inA = t => a.some(x => x.t === t), inB = t => b.some(x => x.t === t), mine = live.filter(t => t.wb.r === r);
    const named = new Set();
    if (a.length === b.length) a.forEach((x, i) => { // 글만 고친 줄은 이름만 바꿈
      const y = b[i]; if (x.t === y.t || inB(x.t) || inA(y.t)) return;
      named.add(y.t).add(x.t);
      mine.filter(t => t.wb.fx === x.t).forEach(t => up.push({ id: t.id, wb: { ...t.wb, fx: y.t }, ...(t.text === x.t ? { text: y.t, s: y.s } : {}) }));
    });
    mine.forEach(t => { if (!inB(t.wb.fx) && !named.has(t.wb.fx)) del.push(t.id); });
    b.forEach(y => { if (!inA(y.t) && !named.has(y.t)) fresh.push([r, y]); });
  }
  const from = cur.to < shift(today, -1) ? today : shift(cur.to, 1);
  for (let d = today; d <= end; d = shift(d, 1)) {
    if (d < from) fresh.forEach(([r, y]) => { if (wday(d) === r) up.push(mk(d, y)); });
    else L[wday(d)].forEach(y => up.push(mk(d, y)));
  }
  return { del, up, ev: [], fix: { to: end > cur.to ? end : cur.to, L } };
}
