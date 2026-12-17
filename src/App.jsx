import { useEffect, useState, useCallback } from 'react';
import { api, mode } from './backend.js';
import { css } from './css.js';
import Planner from './pages/Planner.jsx';
import Coach from './pages/Coach.jsx';
import Report from './pages/Report.jsx';
import Admin from './pages/Admin.jsx';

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
const centerMsg = css(`text-align: center; padding: 80px 16px; font-size: 15px; font-weight: 700; color: #59616B`);

function DemoBanner() {
  if (mode !== 'demo') return null;
  return <div style={css(`background: #FFF1C4; color: #1F2328; font-size: 12px; font-weight: 800; text-align: center; padding: 6px 12px`)}>체험 모드 · 서버 연결 전이라 이 브라우저에만 저장돼요 (같은 브라우저의 다른 탭끼리는 실시간으로 맞춰져요)</div>;
}

function Field({ id, label: l, ...rest }) {
  return <div><label htmlFor={id} style={label}>{l}</label><input id={id} style={input} {...rest} /></div>;
}

function Login() {
  const [f, setF] = useState({ id: '', pw: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true);
    try { await api.signIn(f.id, f.pw); go('#/'); } catch (x) { setErr(x.message); } setBusy(false); };
  return (
    <form style={card} onSubmit={submit}>
      <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 44px; width: auto; align-self: flex-start`)} />
      <div style={css(`font-size: 24px; font-weight: 900; letter-spacing: -0.5px; border-bottom: 2px solid #1F2328; padding-bottom: 12px`)}>로그인</div>
      <Field id="lid" label="아이디" autoComplete="username" value={f.id} onChange={e => setF({ ...f, id: e.target.value })} required />
      <Field id="lpw" label="비밀번호" type="password" autoComplete="current-password" value={f.pw} onChange={e => setF({ ...f, pw: e.target.value })} required />
      <div style={errS} role="alert">{err}</div>
      <button style={primary} disabled={busy}>{busy ? '확인 중…' : '로그인'}</button>
      <button type="button" style={link} onClick={() => go('#/signup')}>처음이에요 · 회원가입</button>
    </form>
  );
}

function Signup() {
  const [f, setF] = useState({ role: 'student', name: '', id: '', pw: '', school: '', invite: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => { e.preventDefault(); setErr('');
    if (!/^[a-zA-Z0-9._-]{3,20}$/.test(f.id)) { setErr('아이디는 영문·숫자 3~20자로 해 주세요'); return; }
    setBusy(true);
    try { await api.checkCode(f.invite, f.role);
      await api.signUp({ loginId: f.id, password: f.pw, name: f.name.trim(), role: f.role, school: f.role === 'student' ? f.school.trim() : '', invite: f.invite.trim() }); go('#/'); }
    catch (x) { setErr(x.message); } setBusy(false); };
  const roleBtn = r => css(`flex: 1; min-height: 44px; border-radius: 10px; font-size: 15px; font-weight: 900; font-family: inherit; cursor: pointer; border: 1.5px solid #1F2328; background: ${f.role === r ? '#1F2328' : '#fff'}; color: ${f.role === r ? '#fff' : '#1F2328'}`);
  return (
    <form style={card} onSubmit={submit}>
      <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 44px; width: auto; align-self: flex-start`)} />
      <div style={css(`font-size: 24px; font-weight: 900; letter-spacing: -0.5px; border-bottom: 2px solid #1F2328; padding-bottom: 12px`)}>회원가입</div>
      <div style={css(`display: flex; gap: 8px`)} role="group" aria-label="가입 유형">
        <button type="button" style={roleBtn('student')} aria-pressed={f.role === 'student'} onClick={() => setF({ ...f, role: 'student' })}>학생</button>
        <button type="button" style={roleBtn('coach')} aria-pressed={f.role === 'coach'} onClick={() => setF({ ...f, role: 'coach' })}>코치</button>
      </div>
      <Field id="sname" label="이름" value={f.name} onChange={set('name')} required />
      <Field id="sid" label="아이디 (영문·숫자)" autoComplete="username" value={f.id} onChange={set('id')} required />
      <Field id="spw" label="비밀번호 (6자 이상)" type="password" autoComplete="new-password" value={f.pw} onChange={set('pw')} required minLength={6} />
      {f.role === 'student' && <Field id="sschool" label="학교 · 학년" placeholder="예: OO고 2학년" value={f.school} onChange={set('school')} />}
      <Field id="sinvite" label={f.role === 'coach' ? '내 코치ID' : '담당 선생님 코치ID'} value={f.invite} onChange={set('invite')} required />
      <div style={errS} role="alert">{err}</div>
      <button style={primary} disabled={busy}>{busy ? '가입 중…' : '가입하기'}</button>
      <button type="button" style={link} onClick={() => go('#/login')}>이미 계정이 있어요 · 로그인</button>
    </form>
  );
}

function Me({ me, reload }) {
  const [f, setF] = useState({ name: me.name, school: me.school || '', code: '' });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const save = async e => { e.preventDefault(); setErr(''); setMsg('');
    try { await api.updateMe({ name: f.name.trim(), school: f.school.trim() }); setMsg('저장했어요'); reload(); } catch (x) { setErr(x.message); } };
  const join = async () => { setErr(''); setMsg('');
    try { const n = await api.joinCoach(f.code); setMsg(n + ' 코치님과 연결됐어요'); setF({ ...f, code: '' }); reload(); } catch (x) { setErr(x.message); } };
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
        <div style={css(`font-size: 12px; font-weight: 900`)}>담당 코치</div>
        <div style={css(`font-size: 16px; font-weight: 800; margin: 6px 0 10px`)}>{me.coach_id ? (me.coach_name || '연결됨') + ' 코치' : '아직 연결 안 됨'}</div>
        <div style={css(`display: flex; gap: 8px; align-items: flex-end`)}>
          <div style={css(`flex: 1`)}><Field id="mcode" label={me.coach_id ? '다른 코치로 바꾸기 · 코치ID' : '담당 선생님 코치ID 넣기'} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></div>
          <button type="button" onClick={join} style={css(`border: 1.5px solid #1F2328; background: #fff; border-radius: 10px; min-height: 44px; padding: 0 16px; font-weight: 800; font-family: inherit; cursor: pointer`)}>연결</button>
        </div>
      </div>
      <div style={errS} role="alert">{err}</div>
      <div style={css(`font-size: 13px; font-weight: 800; color: #1F5FBF; min-height: 18px`)}>{msg}</div>
    </form>
  );
}

function StudentLoader({ me, studentId, render }) {
  const [st, setSt] = useState(null);
  useEffect(() => { let off = false; setSt(null);
    Promise.all([studentId === me.id ? Promise.resolve(me) : api.profile(studentId), api.loadPlanner(studentId)])
      .then(([student, data]) => !off && setSt({ student, data })).catch(e => !off && setSt({ error: e.message }));
    return () => { off = true; }; }, [studentId]);
  if (!st) return <div style={centerMsg}>불러오는 중…</div>;
  if (st.error) return <div style={centerMsg}>{st.error} <br /><a href="#/">처음으로</a></div>;
  return render(st);
}

export default function App() {
  const hash = useHash();
  const [me, setMe] = useState(undefined);
  const reload = useCallback(async () => { try { setMe(await api.me()); } catch (_) { setMe(null); } }, []);
  useEffect(() => { reload(); return api.onAuth(() => reload()); }, [reload]);
  useEffect(() => { if (me && me.id) api.logActivity('visit'); }, [me && me.id]);

  let body;
  const parts = hash.replace(/^#\/?/, '').split('/');
  if (me === undefined) body = <div style={centerMsg}>불러오는 중…</div>;
  else if (!me) body = <div style={page}>{parts[0] === 'signup' ? <Signup /> : <Login />}</div>;
  else if (me.is_admin && parts[0] === 'admin') body = <Admin me={me} />;
  else if (me.role === 'coach' || me.is_admin) {
    if (parts[0] === 'planner' && parts[1]) body = <StudentLoader me={me} studentId={parts[1]} render={s => <Planner key={parts[1]} me={me} studentId={parts[1]} student={s.student} initial={s.data} />} />;
    else if (parts[0] === 'report' && parts[1]) body = <StudentLoader me={me} studentId={parts[1]} render={s => <Report key={parts[1]} student={s.student} data={s.data} />} />;
    else if (me.role !== 'coach') { setTimeout(() => go('#/admin')); body = <div style={centerMsg}>…</div>; }
    else { if (parts[0] !== 'coach') setTimeout(() => go('#/coach')); body = <Coach me={me} />; }
  } else {
    if (parts[0] === 'me') body = <div style={page}><Me me={me} reload={reload} /></div>;
    else { if (parts[0] && parts[0] !== 'planner') setTimeout(() => go('#/')); body = <StudentLoader me={me} studentId={me.id} render={s => <Planner key={me.id} me={me} studentId={me.id} student={s.student} initial={s.data} />} />; }
  }
  return <><DemoBanner />{body}</>;
}
