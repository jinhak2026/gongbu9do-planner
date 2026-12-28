import { useEffect, useRef, useState } from 'react';
import { api } from '../backend.js';
import { css } from '../css.js';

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

function makeStore(sid, rows, onStatus) {
  let wait = {}, going = null, timer = null, win = null, closed = false;
  const has = p => Object.keys(p).length > 0;
  const flush = async () => {
    clearTimeout(timer);
    if (going || !has(wait)) return;
    going = wait; wait = {}; onStatus('saving');
    try { await api.patchWorkbook(sid, going); going = null; onStatus(has(wait) ? 'saving' : 'saved'); if (has(wait)) flush(); }
    catch (_) { wait = join(going, wait); going = null; onStatus('error'); if (!closed) timer = setTimeout(flush, 3000); }
  };
  return {
    flush, dirty: () => !!going || has(wait),
    // 서버에서 받은 줄: 아직 저장 중인 내 변경은 그대로 두고 넘김
    take(remote) {
      const out = {};
      for (const k in remote) out[k] = overlay(overlay(remote[k], going && going[k]), wait[k]);
      if (win) win.__wbTake(clone(out)); else Object.assign(rows, out);
    },
    attach(w) { win = w; }, close() { closed = true; win = null; flush(); },
    bridge: {
      rows: () => clone(rows), ready() {},
      patch(p) { wait = join(wait, clone(p)); onStatus('saving'); clearTimeout(timer); timer = setTimeout(flush, 500); }
    }
  };
}

const TEXT = { saving: '저장 중…', saved: '저장됨', error: '저장 안 됨 · 다시 시도 중' };

export default function Workbook({ me, studentId, student, initial }) {
  const [status, setStatus] = useState('');
  const frame = useRef(null), store = useRef(null);
  if (!store.current) store.current = makeStore(studentId, { ...initial }, s => setStatus(s));
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const st = store.current;
    const own = studentId === me.id, at = h => location.href.split('#')[0] + h;
    window.__wb = { ...st.bridge, planner: at(own ? '#/' : '#/planner/' + studentId), check: at(own ? '#/startcheck' : '#/startcheck/' + studentId), ready() { st.attach(frame.current.contentWindow); setOpen(true); } };
    const off = api.subscribeWorkbook(studentId, rows => st.take(rows));
    const hide = () => { if (document.hidden) st.flush(); };
    const leave = e => { if (st.dirty()) { st.flush(); e.preventDefault(); } };
    document.addEventListener('visibilitychange', hide); window.addEventListener('beforeunload', leave); window.addEventListener('online', st.flush);
    frame.current.src = './workbook/index.html?m=1';
    return () => { off(); st.close(); delete window.__wb; document.removeEventListener('visibilitychange', hide); window.removeEventListener('beforeunload', leave); window.removeEventListener('online', st.flush); };
  }, []);
  const bar = css(`flex: none; height: 34px; box-sizing: border-box; padding: 0 16px; display: flex; align-items: center; gap: 14px; font-size: 13px; font-weight: 700; color: #1F2328; background: #fff; border-bottom: 1px solid #DDD7D0`);
  return (
    <div style={css(`height: 100dvh; display: flex; flex-direction: column; background: #EDE8E3; font-family: 'SUIT', system-ui, sans-serif`)}>
      <div style={bar}>
        <span>{studentId === me.id ? '내 워크북' : student.name + ' 회원 워크북'}</span>
        <span role="status" style={{ fontWeight: 600, color: status === 'error' ? '#D6304A' : '#6B727B' }}>{open ? TEXT[status] || '' : '불러오는 중…'}</span>
        <a href={studentId === me.id ? '#/' : '#/planner/' + studentId} style={css(`margin-left: auto; color: #1F2328`)}>플래너 보기</a>
      </div>
      <iframe ref={frame} title="워크북" style={css(`flex: 1; width: 100%; border: 0; display: block`)} />
    </div>
  );
}
