import { useEffect, useRef, useState } from 'react';
import { api } from '../backend.js';
import { css } from '../css.js';
import { applyPlan, joinPlan, emptyPlan, fixPatch } from '../wbplan.js';

// 회원별 워크북. 화면은 public/workbook(따로 만든 한 페이지)이고, 여기서는 회원 기록을 불러와 넘겨주고 바뀐 칸을 저장함.
const clone = x => JSON.parse(JSON.stringify(x));
const overlay = (row, p) => { if (!p) return row; const r = { ...row, ...p.set }; p.del.forEach(f => delete r[f]); return r; };
const join = (a, b) => { // 아직 못 보낸 변경 a 위에 새 변경 b를 겹침
  const o = { ...a };
  for (const k in b) {
    const x = o[k] || { set: {}, del: [] }, set = { ...x.set, ...b[k].set };
    b[k].del.forEach(f => delete set[f]);
    o[k] = { set, del: [...new Set([...x.del, ...b[k].del])].filter(f => !(f in set)) };
  }
  return o;
};

const NONE = { row: {}, plan: {} };
const merge = (a, b) => ({ row: join(a.row, b.row), plan: joinPlan(a.plan, b.plan) });
let last = null; // 마지막에 연 워크북. 플래너로 넘어갈 때 저장이 끝나기를 기다림
export const settled = async () => { for (let i = 0; i < 60 && last && last.dirty(); i++) await new Promise(r => setTimeout(r, 100)); };

function makeStore(sid, rows, data, onStatus) {
  let wait = NONE, going = null, timer = null, win = null, closed = false, plan = data;
  const has = p => Object.keys(p.row).length > 0 || !emptyPlan(p.plan);
  const flush = async () => {
    clearTimeout(timer);
    if (going || !has(wait)) return;
    going = wait; wait = NONE; onStatus('saving');
    try {
      if (Object.keys(going.row).length) { await api.patchWorkbook(sid, going.row); going = { ...going, row: {} }; }
      if (!emptyPlan(going.plan)) await api.patchPlan(sid, going.plan);
      going = null; onStatus(has(wait) ? 'saving' : 'saved'); if (has(wait)) flush();
    } catch (_) { wait = merge(going, wait); going = null; onStatus('error'); if (!closed) timer = setTimeout(flush, 3000); }
  };
  const later = p => { wait = merge(wait, p); onStatus('saving'); clearTimeout(timer); timer = setTimeout(flush, 500); };
  const planOut = () => clone({ tasks: (plan.tasks || []).filter(t => t.wb && !t.wb.fx), events: plan.events || {}, wbEv: plan.wbEv || {} });
  const store = {
    flush, dirty: () => !!going || has(wait),
    // 서버에서 받은 줄: 아직 저장 중인 내 변경은 그대로 두고 넘김
    take(remote) {
      const out = {};
      for (const k in remote) out[k] = overlay(overlay(remote[k], going && going.row[k]), wait.row[k]);
      if (win) win.__wbTake(clone(out)); else Object.assign(rows, out);
    },
    takePlan(remote) { plan = remote; if (going) plan = applyPlan(plan, going.plan); plan = applyPlan(plan, wait.plan); if (win) win.__wbPlan(planOut()); },
    attach(w) { win = w; }, close() { closed = true; win = null; flush(); },
    bridge: {
      rows: () => clone(rows), plan: planOut, ready() {},
      patch(p) { later({ row: clone(p), plan: {} }); },
      task(p) { const q = clone(p); plan = applyPlan(plan, q); later({ row: {}, plan: q }); },
      fix(L) { const q = fixPatch(plan, clone(L)); if (!q) return; plan = applyPlan(plan, q); later({ row: {}, plan: q }); }
    }
  };
  return (last = store);
}

const TEXT = { saving: '저장 중…', saved: '저장됨', error: '저장 안 됨 · 다시 시도 중' };

export default function Workbook({ me, studentId, student, initial, go }) {
  const [status, setStatus] = useState('');
  const frame = useRef(null), store = useRef(null);
  if (!store.current) store.current = makeStore(studentId, { ...initial.rows }, initial.plan, s => setStatus(s));
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const st = store.current;
    const own = studentId === me.id, at = h => location.href.split('#')[0] + h;
    window.__wb = { ...st.bridge, go, planner: at(own ? '#/' : '#/planner/' + studentId), check: at(own ? '#/startcheck' : '#/startcheck/' + studentId), ready() { st.attach(frame.current.contentWindow); setOpen(true); } };
    const off = api.subscribeWorkbook(studentId, rows => st.take(rows)), off2 = api.subscribePlan(studentId, data => st.takePlan(data));
    const hide = () => { if (document.hidden) st.flush(); };
    const leave = e => { if (st.dirty()) { st.flush(); e.preventDefault(); } };
    document.addEventListener('visibilitychange', hide); window.addEventListener('beforeunload', leave); window.addEventListener('online', st.flush);
    frame.current.src = './workbook/index.html?m=1&v=' + __BUILD__; // 새로 올리면 브라우저에 남은 예전 화면을 쓰지 않게 함
    return () => { off(); off2(); st.close(); delete window.__wb; document.removeEventListener('visibilitychange', hide); window.removeEventListener('beforeunload', leave); window.removeEventListener('online', st.flush); };
  }, []);
  const bar = css(`flex: none; height: 34px; box-sizing: border-box; padding: 0 16px; display: flex; align-items: center; gap: 14px; font-size: 13px; font-weight: 700; color: #1F2328; background: #fff; border-bottom: 1px solid #DDD7D0`);
  return (
    <div style={css(`height: 100dvh; display: flex; flex-direction: column; background: #EDE8E3; font-family: 'SUIT', system-ui, sans-serif`)}>
      <div style={bar}>
        {studentId !== me.id && <a href="#/" style={css(`color: #1F2328`)}>&lt; 회원 목록</a>}
        <span>{studentId === me.id ? '내 워크북' : student.name + ' 회원 워크북'}</span>
        <span role="status" style={{ fontWeight: 600, color: status === 'error' ? '#D6304A' : '#6B727B' }}>{open ? TEXT[status] || '' : '불러오는 중…'}</span>
      </div>
      <iframe ref={frame} title="워크북" style={css(`flex: 1; width: 100%; border: 0; display: block`)} />
    </div>
  );
}
