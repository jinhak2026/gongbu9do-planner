import { useEffect, useState, useCallback } from 'react';
import { api, mode } from './backend.js';
import { css } from './css.js';
import Planner from './pages/Planner.jsx';
import Coach from './pages/Coach.jsx';
import CoachHomework from './pages/CoachHomework.jsx';
import Report from './pages/Report.jsx';
import Admin from './pages/Admin.jsx';
import StartCheck from './pages/StartCheck.jsx';
import Workbook, { settled } from './pages/Workbook.jsx';
import { fixPatch } from './wbplan.js';
import Feedback from './Feedback.jsx';

const useHash = () => {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => { const f = () => setH(location.hash || '#/'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return h;
};
const go = h => { location.hash = h; };

const page = css(`font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; background: #F5F6F8; min-height: 100vh; box-sizing: border-box; padding: 24px 16px`);
const card = css(`max-width: 420px; margin: 6vh auto 0; background: #fff; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 32px 28px; display: flex; flex-direction: column; gap: 14px`);
const label = css(`font-size: 12px; font-weight: 900; display: block; margin-bottom: 6px`);
const input = css(`width: 100%; box-sizing: border-box; border: 0; border-bottom: 1.5px solid #1F2328; padding: 10px 2px; font-size: 16px; font-weight: 600; background: transparent; font-family: inherit; outline-offset: 2px`);
const primary = css(`border: 0; background: #1F2328; color: #fff; border-radius: 10px; min-height: 48px; font-size: 15px; font-weight: 800; font-family: inherit; cursor: pointer`);
const link = css(`border: 0; background: transparent; color: #59616B; font-size: 13px; font-weight: 800; font-family: inherit; cursor: pointer; padding: 8px; text-decoration: underline`);
const errS = css(`font-size: 13px; font-weight: 700; color: #D6304A; min-height: 18px`);
const pageCenter = { ...page, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: '8vh' };
const cardCenter = { ...card, margin: 0, width: '100%' };
const centerMsg = css(`text-align: center; padding: 80px 16px; font-size: 15px; font-weight: 700; color: #59616B`);

function DemoBanner() {
  if (mode !== 'demo') return null;
  return <div style={css(`background: #FFF1C4; color: #1F2328; font-size: 12px; font-weight: 800; text-align: center; padding: 6px 12px`)}>오프라인 버전 · 기록은 이 컴퓨터의 이 브라우저에만 저장돼요</div>;
}

function Field({ id, label: l, inline, ...rest }) {
  if (inline) return (
    <div style={css(`display: flex; align-items: stretch; border-bottom: 1.5px solid #1F2328`)}>
      <label htmlFor={id} style={css(`flex: 0 0 auto; width: 104px; box-sizing: border-box; display: flex; align-items: center; font-size: 14px; font-weight: 900; white-space: nowrap; border-right: 1px dashed #C9CED5; cursor: text`)}>{l}</label>
      <input id={id} className="lgin" style={css(`flex: 1; min-width: 0; box-sizing: border-box; border: 0; padding: 14px 12px; font-size: 16px; font-weight: 600; background: transparent; font-family: inherit`)} {...rest} />
    </div>);
  return <div><label htmlFor={id} style={label}>{l}</label><input id={id} style={input} {...rest} /></div>;
}

function Login() {
  const [f, setF] = useState({ id: '', name: '', pw: '', remember: false }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true);
    try { await api.signIn(f.id, f.pw, f.name, f.remember); go('#/'); } catch (x) { setErr(x.message); } setBusy(false); };
  return (
    <form style={cardCenter} onSubmit={submit}>
      <div style={css(`display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 2px solid #1F2328; padding-bottom: 12px`)}>
        <div style={css(`font-size: 24px; font-weight: 900; letter-spacing: -0.5px`)}>로그인</div>
        <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 44px; width: auto`)} />
      </div>
      <div style={css(`display: flex; flex-direction: column; margin-top: -14px`)}>
      <Field inline id="lid" label="아이디" autoComplete="username" autoCapitalize="none" value={f.id} onChange={e => setF({ ...f, id: e.target.value })} required />
      <Field inline id="lname" label="이름" autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} required />
      <Field inline id="lpw" label="비밀번호" type="password" autoComplete="current-password" value={f.pw} onChange={e => setF({ ...f, pw: e.target.value })} required />
      </div>
      <label style={css(`display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; cursor: pointer; min-height: 32px`)}>
        <input type="checkbox" checked={f.remember} onChange={e => setF({ ...f, remember: e.target.checked })} style={css(`width: 18px; height: 18px`)} />자동 로그인
      </label>
      <div style={errS} role="alert">{err}</div>
      <button style={primary} disabled={busy}>{busy ? '확인 중…' : '로그인'}</button>
      <div style={css(`font-size: 12px; font-weight: 700; color: #59616B; line-height: 1.6; text-align: center`)}><span style={css(`color: #D6304A; font-weight: 900; font-size: 13px`)}>처음 로그인할 때 비밀번호는 아이디와 같아요.</span><br />로그인이 안 되면 담당 선생님이나 관리자에게 문의해 주세요.</div>
    </form>
  );
}

function ChangePw({ me, reload }) {
  const [f, setF] = useState({ a: '', b: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr('');
    if (f.a.length < 6) { setErr('비밀번호는 6자 이상으로 해 주세요'); return; }
    if (f.a !== f.b) { setErr('두 비밀번호가 서로 달라요'); return; }
    if (f.a.toLowerCase() === String(me.login_id || '').toLowerCase()) { setErr('아이디와 다른 비밀번호로 해 주세요'); return; }
    setBusy(true);
    try { await api.changePassword(f.a); await reload(); } catch (x) { setErr(x.message); } setBusy(false); };
  return (
    <form style={cardCenter} onSubmit={submit}>
      <div style={css(`display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 2px solid #1F2328; padding-bottom: 12px`)}>
        <div style={css(`font-size: 24px; font-weight: 900; letter-spacing: -0.5px`)}>새 비밀번호 만들기</div>
        <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 44px; width: auto`)} />
      </div>
      <div style={css(`font-size: 14px; font-weight: 700; color: #59616B; line-height: 1.6`)}>{me.name}님, 처음 로그인했어요. 앞으로 쓸 비밀번호를 정해 주세요.</div>
      <div style={css(`display: flex; flex-direction: column`)}>
      <Field inline id="npw" label="새 비밀번호" placeholder="6자 이상" type="password" autoComplete="new-password" value={f.a} onChange={e => setF({ ...f, a: e.target.value })} required minLength={6} />
      <Field inline id="npw2" label="비밀번호 확인" type="password" autoComplete="new-password" value={f.b} onChange={e => setF({ ...f, b: e.target.value })} required />
      </div>
      <div style={errS} role="alert">{err}</div>
      <button style={primary} disabled={busy}>{busy ? '저장 중…' : '저장하고 시작하기'}</button>
      <button type="button" style={link} onClick={() => api.signOut()}>로그아웃</button>
    </form>
  );
}

function Me({ me, reload }) {
  const [f, setF] = useState({ name: me.name, school: me.school || '', code: '' });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const save = async e => { e.preventDefault(); setErr(''); setMsg('');
    try { await api.updateMe({ name: f.name.trim(), school: f.school.trim() }); setMsg('저장했어요'); reload(); } catch (x) { setErr(x.message); } };
  return (
    <form style={card} onSubmit={save}>
      <div style={css(`display: flex; justify-content: space-between; align-items: center`)}>
        <button type="button" style={link} onClick={() => go('#/')}>← 플래너로</button>
        <button type="button" style={link} onClick={() => api.signOut()}>로그아웃</button>
      </div>
      <div style={css(`font-size: 24px; font-weight: 900; border-bottom: 2px solid #1F2328; padding-bottom: 12px`)}>내 정보</div>
      <div style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>아이디 {me.login_id}</div>
      <Field id="mname" label="이름" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} required />
      <Field id="mschool" label="학교 · 학년" value={f.school} onChange={e => setF({ ...f, school: e.target.value })} />
      <button style={primary}>저장</button>
      <div style={css(`border-top: 1.5px solid #1F2328; padding-top: 14px; margin-top: 6px`)}>
        <div style={css(`font-size: 12px; font-weight: 900`)}>담당 선생님</div>
        <div style={css(`font-size: 16px; font-weight: 800; margin: 6px 0 0`)}>{me.coach_id ? (me.coach_name || '연결됨') + ' 선생님' : '아직 연결 안 됨'}</div>
      </div>
      <div style={errS} role="alert">{err}</div>
      <div style={css(`font-size: 13px; font-weight: 800; color: #1F5FBF; min-height: 18px`)}>{msg}</div>
    </form>
  );
}

function StudentLoader({ me, studentId, load = api.loadPlanner, render }) {
  const [st, setSt] = useState(null);
  useEffect(() => { let off = false; setSt(null);
    Promise.all([studentId === me.id ? Promise.resolve(me) : api.profile(studentId), load.call(api, studentId)])
      .then(([student, data]) => !off && setSt({ student, data })).catch(e => !off && setSt({ error: e.message }));
    return () => { off = true; }; }, [studentId]);
  if (!st) return <div style={centerMsg}>불러오는 중…</div>;
  if (st.error) return <div style={centerMsg}>{st.error} <br /><a href="#/">처음으로</a></div>;
  return render(st);
}

// 플래너 기록: 워크북 저장이 끝난 뒤에 읽고, 매주 고정한 할 일을 앞으로 4주까지 이어 넣음
async function loadPlan(sid) {
  await settled();
  const data = await api.loadPlanner(sid), p = fixPatch(data);
  if (!p) return data;
  try { await api.patchPlan(sid, p); return await api.loadPlanner(sid); } catch (_) { return data; }
}
async function loadBook(sid) { const [rows, plan] = await Promise.all([api.loadWorkbook(sid), loadPlan(sid)]); return { rows, plan }; }

export default function App() {
  const hash = useHash();
  const [me, setMe] = useState(undefined);
  const reload = useCallback(async () => { try { setMe(await api.me()); } catch (_) { setMe(null); } }, []);
  useEffect(() => { reload(); return api.onAuth(() => reload()); }, [reload]);
  useEffect(() => { if (me && me.id) api.logActivity('visit'); }, [me && me.id]);

  let body;
  const parts = hash.replace(/^#\/?/, '').split('/');
  if (me === undefined) body = <div style={centerMsg}>불러오는 중…</div>;
  else if (!me) body = <div style={pageCenter}><Login /></div>;
  else if (me.must_change_pw) body = <div style={pageCenter}><ChangePw me={me} reload={reload} /></div>;
  else if (me.role === 'admin' && !((parts[0] === 'planner' || parts[0] === 'workbook' || parts[0] === 'report' || parts[0] === 'startcheck') && parts[1])) {
    if (parts[0] !== 'admin') setTimeout(() => go('#/admin'));
    body = <Admin me={me} />;
  }
  else if (me.role === 'coach' || me.role === 'admin') {
    if (parts[0] === 'planner' && parts[1]) body = <StudentLoader me={me} studentId={parts[1]} load={loadPlan} render={s => <Planner key={parts[1]} me={me} studentId={parts[1]} student={s.student} initial={s.data} />} />;
    else if (parts[0] === 'workbook' && parts[1]) body = <StudentLoader key={'wb' + parts[1]} me={me} studentId={parts[1]} load={loadBook} render={s => <Workbook me={me} studentId={parts[1]} student={s.student} initial={s.data} go={parts[2]} />} />;
    else if (parts[0] === 'startcheck' && parts[1]) body = <StudentLoader me={me} studentId={parts[1]} render={s => <StartCheck key={parts[1]} me={me} studentId={parts[1]} student={s.student} initial={s.data} />} />;
    else if (parts[0] === 'report' && parts[1]) body = <StudentLoader me={me} studentId={parts[1]} render={s => <Report key={parts[1]} student={s.student} data={s.data} />} />;
    else if (parts[0] === 'homework' && me.role === 'coach') body = <CoachHomework me={me} />;
    else { if (parts[0] !== 'coach') setTimeout(() => go('#/coach')); body = <Coach me={me} />; }
  } else {
    if (parts[0] === 'me') body = <div style={page}><Me me={me} reload={reload} /></div>;
    else if (parts[0] === 'workbook') body = <StudentLoader key={'wb' + me.id} me={me} studentId={me.id} load={loadBook} render={s => <Workbook me={me} studentId={me.id} student={s.student} initial={s.data} go={parts[1]} />} />;
    else if (parts[0] === 'startcheck') body = <StudentLoader me={me} studentId={me.id} render={s => <StartCheck key={'sc' + me.id} me={me} studentId={me.id} student={s.student} initial={s.data} />} />;
    else { if (parts[0] && parts[0] !== 'planner') setTimeout(() => go('#/')); body = <StudentLoader me={me} studentId={me.id} load={loadPlan} render={s => <Planner key={me.id} me={me} studentId={me.id} student={s.student} initial={s.data} />} />; }
  }
  const showFb = me && !me.must_change_pw && me.role !== 'admin' && parts[0] !== 'workbook';
  return <><DemoBanner />{body}{showFb && <Feedback />}</>;
}
