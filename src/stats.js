// Shared numbers computed from a student's planner data.
export const pad = n => String(n).padStart(2, '0');
export const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const shift = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const today = () => key(new Date());
export const SUBJ_NAME = { kor: '국어', math: '수학', eng: '영어', sci: '과학', soc: '사회', etc: '기타' };
export const hmKo = m => (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60 ? (m % 60) + '분' : (m >= 60 ? '' : '0분'));

export function studyMin(data, k) { return Object.keys((data.cells || {})[k] || {}).length * 10; }
export function tasksOn(data, k) { return (data.tasks || []).filter(t => t.date === k); }
export function active(data, k) { return studyMin(data, k) > 0 || tasksOn(data, k).some(t => t.done); }

export function isClassDay(data, k) {
  const mv = data.classMoves || {};
  if (Object.values(mv).includes(k)) return true;
  if (k in mv) return false;
  return (data.classDays || []).includes(parse(k).getDay());
}
export function rate(data, from, to) {
  const ts = (data.tasks || []).filter(t => t.date >= from && t.date <= to);
  return ts.length ? Math.round(ts.filter(t => t.done).length / ts.length * 100) : null;
}
export function streak(data) {
  let k = today(); if (!active(data, k)) k = shift(k, -1);
  let n = 0; while (active(data, k) && n < 400) { n++; k = shift(k, -1); }
  return n;
}
export function daysSinceActive(data) {
  let k = today(); for (let n = 0; n < 60; n++) { if (active(data, k) || tasksOn(data, k).length) return n; k = shift(k, -1); }
  return 60;
}
