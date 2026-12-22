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

// 코치 화면용 요약. 서버에서는 supabase/coach_light.sql 이 같은 값을 계산함 (여기는 체험판용이자 비교 기준)
export function coachRow(p, data, T) {
  const d = data || {}; const sc = d.startCheck || null;
  return { id: p.id, name: p.name, login_id: p.login_id, school: p.school, terminated: !!p.terminated, created_at: p.created_at,
    streak: streak(d), idle: daysSinceActive(d), r7: rate(d, shift(T, -7), shift(T, -1)), todayMin: studyMin(d, T), wrote: tasksOn(d, T).length > 0,
    classDays: d.classDays || [], classMoves: d.classMoves || {}, sc };
}
export function coachDetail(data, T) {
  const d = data || {}; const by = {}; const from = shift(T, -60);
  (d.tasks || []).filter(t => t.date >= from && t.date <= T).forEach(t => { const o = by[t.date] = by[t.date] || {}; const r = o[t.s || 'etc'] = o[t.s || 'etc'] || [0, 0]; r[1]++; if (t.done) r[0]++; });
  return { mins: Array.from({ length: 14 }, (_, i) => studyMin(d, shift(T, i - 13))), by };
}
