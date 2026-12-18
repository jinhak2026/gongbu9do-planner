// 관리자 페이지: 사용현황 대시보드 · 계정 관리 · 코치ID 관리
import { useEffect, useMemo, useState } from 'react';
import { api } from '../backend.js';
import { css } from '../css.js';
import { today, shift, parse, studyMin, tasksOn, active, rate, daysSinceActive, hmKo } from '../stats.js';

const C = { ink: '#1F2328', sub: '#59616B', mute: '#8A929C', line: '#E3E6EA', red: '#D6304A', blue: '#7FA7E8', bg: '#F5F6F8' };
const page = `font-family: 'SUIT', system-ui, sans-serif; color: ${C.ink}; background: ${C.bg}; min-height: 100vh; padding: 20px 16px 60px; box-sizing: border-box`;
const wrap = `max-width: 1180px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px`;
const card = `background: #fff; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 24px 24px 20px`;
const h2 = `font-size: 13px; font-weight: 900; letter-spacing: 1px; padding-bottom: 10px; border-bottom: 2px solid ${C.ink}; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap`;
const small = `font-size: 12px; font-weight: 700; color: ${C.sub}`;
const btn = `border: 1px solid ${C.ink}; background: #fff; border-radius: 999px; padding: 6px 14px; font-size: 13px; font-weight: 800; min-height: 34px; font-family: inherit; cursor: pointer`;
const btnDark = `border: 1px solid ${C.ink}; background: ${C.ink}; color: #fff; border-radius: 999px; padding: 6px 16px; font-size: 13px; font-weight: 800; min-height: 34px; font-family: inherit; cursor: pointer`;
const btnText = `border: 0; background: transparent; color: ${C.sub}; font-size: 13px; font-weight: 800; padding: 6px 4px; min-height: 34px; font-family: inherit; cursor: pointer`;
const input = `border: 0; border-bottom: 1.5px solid ${C.ink}; padding: 8px 2px; font-size: 14px; font-weight: 600; background: transparent; font-family: inherit; min-width: 0`;
const th = `text-align: left; font-size: 11px; font-weight: 900; color: ${C.sub}; padding: 10px 8px; border-bottom: 1.5px solid ${C.ink}; white-space: nowrap`;
const td = `font-size: 13px; font-weight: 600; padding: 10px 8px; border-bottom: 1px solid ${C.line}; white-space: nowrap`;

const fmtDay = k => { const d = parse(k); return (d.getMonth() + 1) + '.' + d.getDate(); };
const fmtWhen = iso => {
  if (!iso) return '—';
  const d = new Date(iso); const days = Math.floor((Date.now() - d) / 86400000);
  const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  if (days < 1 && d.getDate() === new Date().getDate()) return '오늘 ' + hm;
  return (d.getMonth() + 1) + '.' + d.getDate() + (days < 7 ? ' ' + hm : '');
};
const ROLE = { student: '회원', coach: '코치', admin: '관리자' };
const coachIds = s => [s.coach_id, ...(s.coaches || [])].filter((v, i, a) => v && a.indexOf(v) === i);

export default function Admin({ me }) {
  const [tab, setTab] = useState('dash');
  const [accs, setAccs] = useState(null); const [act, setAct] = useState([]);
  const [err, setErr] = useState('');
  const [fb, setFb] = useState(null);
  const loadFb = async () => { try { setFb(await api.adminFeedback()); } catch (e) { setFb(f => f || []); setErr(e.message); } };
  useEffect(() => { loadFb(); const iv = setInterval(loadFb, 60000); return () => clearInterval(iv); }, []);
  const newFb = (fb || []).filter(f => !f.checked).length;
  const load = async () => {
    try { const [a, b] = await Promise.all([api.adminAccounts(), api.adminActivity(30)]); setAccs(a); setAct(b); setErr(''); }
    catch (e) { setErr(e.message); setAccs(a => a || []); }
  };
  useEffect(() => { load(); const iv = setInterval(load, 60000); return () => clearInterval(iv); }, []);

  const tabBtn = k => css(`border: 0; border-radius: 999px; padding: 8px 18px; font-size: 14px; font-weight: 900; min-height: 38px; font-family: inherit; cursor: pointer; background: ${tab === k ? C.ink : 'transparent'}; color: ${tab === k ? '#fff' : C.ink}`);
  return (
    <div style={css(page)}><div style={css(wrap)}>
      <div style={css(`display: flex; align-items: center; gap: 14px; flex-wrap: wrap`)}>
        <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 38px; width: auto`)} />
        <div style={css(`font-size: 20px; font-weight: 900`)}>관리자</div>
        <div style={css(`display: flex; gap: 4px; background: #fff; border-radius: 999px; padding: 4px`)} role="tablist">
          <button style={tabBtn('dash')} onClick={() => setTab('dash')} aria-selected={tab === 'dash'}>사용현황</button>
          <button style={tabBtn('stu')} onClick={() => setTab('stu')} aria-selected={tab === 'stu'}>회원</button>
          <button style={tabBtn('coach')} onClick={() => setTab('coach')} aria-selected={tab === 'coach'}>코치</button>
          <button style={tabBtn('roster')} onClick={() => setTab('roster')} aria-selected={tab === 'roster'}>명단 올리기</button>
          <button style={tabBtn('fb')} onClick={() => { setTab('fb'); loadFb(); }} aria-selected={tab === 'fb'}>의견{newFb > 0 && <span style={css(`margin-left: 6px; background: ${C.red}; color: #fff; border-radius: 999px; padding: 1px 7px; font-size: 11px`)}>{newFb}</span>}</button>
        </div>
        <div style={css(`flex: 1`)} />
        <button style={css(btnText)} onClick={() => api.signOut()}>로그아웃</button>
      </div>
      {err && <div style={css(`color: ${C.red}; font-weight: 800; font-size: 14px`)} role="alert">{err}</div>}
      {tab === 'fb' ? <FeedbackList list={fb} reload={loadFb} />
        : !accs ? <div style={css(`padding: 60px; text-align: center; color: ${C.sub}; font-weight: 700`)}>불러오는 중…</div>
        : tab === 'dash' ? <Dashboard accs={accs} act={act} />
        : tab === 'stu' ? <Accounts key="stu" role="student" me={me} accs={accs} reload={load} />
        : tab === 'coach' ? <Accounts key="coach" role="coach" me={me} accs={accs} reload={load} />
        : <Roster accs={accs} reload={load} />}
    </div></div>
  );
}

/* ---------------------------------------------------------------- 사용현황 */
function Dashboard({ accs, act }) {
  const [coachOpen, setCoachOpen] = useState(false);
  const T = today();
  const students = accs.filter(a => a.role === 'student' && !a.terminated); const coaches = accs.filter(a => a.role === 'coach');
  const visitDays = {}; const photoDays = {};
  act.forEach(r => { const m = r.kind === 'visit' ? visitDays : photoDays; (m[r.day] = m[r.day] || new Set()).add(r.user_id); if (r.kind === 'photo') photoDays[r.day + '#n'] = (photoDays[r.day + '#n'] || 0) + r.n; });
  const inRange = (from) => { const s = new Set(); Object.entries(visitDays).forEach(([d, set]) => { if (d >= from) set.forEach(u => s.add(u)); }); return s; };
  const todayV = (visitDays[T] || new Set()).size; const week = inRange(shift(T, -6)); const month = inRange(shift(T, -29));
  const newWeek = accs.filter(a => a.created_at && a.created_at.slice(0, 10) >= shift(T, -6)).length;
  let photosWeek = 0; for (let i = 0; i < 7; i++) photosWeek += photoDays[shift(T, -i) + '#n'] || 0;

  // 플래너 사용 (최근 7일)
  let tasks7 = 0, done7 = 0, min7 = 0, writers7 = 0;
  students.forEach(s => { let w = false; for (let i = 0; i < 7; i++) { const k = shift(T, -i); const ts = tasksOn(s.data, k); tasks7 += ts.length; done7 += ts.filter(t => t.done).length; min7 += studyMin(s.data, k); if (ts.length || studyMin(s.data, k)) w = true; } if (w) writers7++; });
  const recToday = students.filter(s => tasksOn(s.data, T).length || studyMin(s.data, T)).length;

  // 14일 막대
  const days = Array.from({ length: 14 }, (_, i) => shift(T, i - 13));
  const series = days.map(k => ({ k, v: (visitDays[k] || new Set()).size, rec: students.filter(s => active(s.data, k) || tasksOn(s.data, k).length).length }));
  const max = Math.max(1, ...series.map(x => Math.max(x.v, x.rec)));

  const idle = students.filter(s => !s.must_change_pw).map(s => ({ s, idle: Math.min(daysSinceActive(s.data), s.created_at ? Math.floor((Date.now() - new Date(s.created_at)) / 86400000) : 99) }))
    .filter(x => x.idle >= 3).sort((a, b) => b.idle - a.idle);
  const coachName = id => (accs.find(a => a.id === id) || {}).name || '미연결';

  const tile = (label, value, sub, red) => (
    <div style={css(`flex: 1 1 150px; border-top: 2px solid ${C.ink}; padding: 12px 2px 4px`)}>
      <div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1px; color: ${C.sub}`)}>{label}</div>
      <div style={css(`font-size: 30px; font-weight: 900; letter-spacing: -1px; margin-top: 4px; color: ${red ? C.red : C.ink}; font-variant-numeric: tabular-nums`)}>{value}</div>
      <div style={css(small)}>{sub}</div>
    </div>);
  return (<>
    <div style={css(card)}>
      <div style={css(`display: flex; gap: 18px; flex-wrap: wrap`)}>
        {tile('전체 회원', students.length + coaches.length, `학생 ${students.length} · 코치 ${coaches.length}`)}
        {tile('오늘 접속', todayV, `최근 7일 ${week.size}명 · 30일 ${month.size}명`, true)}
        {tile('오늘 플래너 기록', recToday + '명', `학생 ${students.length}명 중`)}
        {tile('이번 주 새 가입', newWeek, '최근 7일')}
      </div>
    </div>

    <div style={css(card)}>
      <div style={css(h2)}><span>최근 14일</span><span style={css(small)}><Dot c={C.ink} /> 접속한 사람 &nbsp; <Dot c={C.blue} /> 플래너 기록한 학생</span></div>
      <div style={css(`display: grid; grid-template-columns: repeat(14, 1fr); gap: 6px; align-items: end; height: 170px; padding-top: 16px`)}>
        {series.map(x => (
          <div key={x.k} title={`${fmtDay(x.k)} · 접속 ${x.v}명 · 기록 ${x.rec}명`} style={css(`display: flex; gap: 2px; align-items: flex-end; justify-content: center; height: 100%`)}>
            <Bar h={x.v / max} c={C.ink} n={x.v} /><Bar h={x.rec / max} c={C.blue} n={x.rec} />
          </div>))}
      </div>
      <div style={css(`display: grid; grid-template-columns: repeat(14, 1fr); gap: 6px; border-top: 1px solid ${C.ink}; padding-top: 6px`)}>
        {series.map(x => <div key={x.k} style={css(`text-align: center; font-size: 11px; font-weight: 800; color: ${x.k === T ? C.red : C.sub}`)}>{fmtDay(x.k)}</div>)}
      </div>
    </div>

    <div style={css(`display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 18px`)}>
      <div style={css(card)}>
        <div style={css(h2)}><span>최근 7일 플래너 사용</span></div>
        <Row k="계획한 할 일" v={tasks7 + '개'} /><Row k="완료한 할 일" v={done7 + '개' + (tasks7 ? ` (${Math.round(done7 / tasks7 * 100)}%)` : '')} />
        <Row k="타임테이블 공부 기록" v={hmKo(min7)} /><Row k="한 번이라도 기록한 학생" v={`${writers7} / ${students.length}명`} />
      </div>
      <div style={css(card)}>
        <div style={css(h2)}><span>3일 넘게 기록 없는 학생</span><span style={css(small)}>{idle.length}명</span></div>
        {idle.length === 0 ? <div style={css(`${small}; padding: 14px 0`)}>모두 잘 쓰고 있어요</div> :
          idle.slice(0, 8).map(x => <Row key={x.s.id} k={<span>{x.s.name || x.s.login_id} <span style={css(small)}>· {coachIds(x.s).map(coachName).join(', ') || '미연결'} 코치</span></span>} v={<span style={css(`color: ${C.red}`)}>{x.idle >= 60 ? '60일+' : x.idle + '일'}</span>} />)}
      </div>
    </div>

    <div style={css(card)}>
      <button onClick={() => setCoachOpen(!coachOpen)} aria-expanded={coachOpen} style={css(`${h2}; width: 100%; border-top: 0; border-left: 0; border-right: 0; background: transparent; font-family: inherit; color: ${C.ink}; cursor: pointer; text-align: left; ${coachOpen ? '' : 'border-bottom: 0; padding-bottom: 0'}`)}><span>코치별 현황</span><span style={css(small)}>코치 {coaches.length}명 · {coachOpen ? '접기 ▴' : '펼치기 ▾'}</span></button>
      {coachOpen && <div style={css(`overflow-x: auto`)}><table style={css(`width: 100%; border-collapse: collapse; min-width: 560px`)}>
        <thead><tr><th style={css(th)}>코치</th><th style={css(th)}>코치ID</th><th style={css(th)}>담당 학생</th><th style={css(th)}>이번 주 기록한 학생</th><th style={css(th)}>최근 7일 달성률</th><th style={css(th)}>최근 접속</th></tr></thead>
        <tbody>{coaches.map(c => { const mine = students.filter(s => coachIds(s).includes(c.id));
          const w = mine.filter(s => { for (let i = 0; i < 7; i++) { const k = shift(T, -i); if (tasksOn(s.data, k).length || studyMin(s.data, k)) return true; } return false; }).length;
          const rs = mine.map(s => rate(s.data, shift(T, -7), shift(T, -1))).filter(r => r != null);
          return <tr key={c.id}><td style={css(`${td}; font-weight: 800`)}>{c.name}</td><td style={css(td)}>{c.invite_code}</td><td style={css(td)}>{mine.length}명</td><td style={css(td)}>{w}명</td>
            <td style={css(td)}>{rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) + '%' : '—'}</td><td style={css(td)}>{fmtWhen(c.last_seen)}</td></tr>; })}
          {students.some(s => !coachIds(s).length) && <tr><td style={css(`${td}; color: ${C.sub}`)}>코치 미연결</td><td style={css(td)}></td><td style={css(td)}>{students.filter(s => !coachIds(s).length).length}명</td><td style={css(td)}></td><td style={css(td)}></td><td style={css(td)}></td></tr>}
        </tbody></table></div>}
    </div>
  </>);
}
const Dot = ({ c }) => <span style={css(`display: inline-block; width: 8px; height: 8px; border-radius: 2px; background: ${c}; margin-right: 2px`)} />;
const Bar = ({ h, c, n }) => (
  <div style={css(`flex: 0 1 14px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%`)}>
    {n > 0 && <div style={css(`font-size: 10px; font-weight: 800; color: ${C.sub}`)}>{n}</div>}
    <div style={css(`width: 100%; height: ${Math.max(n ? 3 : 0, h * 130)}px; background: ${c}; border-radius: 3px 3px 0 0`)} />
  </div>);
const Row = ({ k, v }) => (
  <div style={css(`display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.line}; font-size: 14px; font-weight: 700`)}><span>{k}</span><span style={css(`font-weight: 900`)}>{v}</span></div>);

/* ---------------------------------------------------------------- 회원 · 코치 관리 */
function Accounts({ me, accs, reload, role }) {
  const [q, setQ] = useState(''); const [selId, setSelId] = useState(null);
  const coaches = accs.filter(a => a.role === 'coach');
  const name = id => (accs.find(a => a.id === id) || {}).name || '';
  const isCoach = role === 'coach';
  const list = useMemo(() => accs.filter(a => a.role === role &&
    (!q.trim() || [a.name, a.login_id, a.school, a.invite_code].join(' ').toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko')), [accs, q, role]);
  const total = accs.filter(a => a.role === role).length;
  const sel = accs.find(a => a.id === selId && a.role === role);
  const heads = isCoach ? ['이름', '코치ID (아이디)', '담당 학생', '가입', '최근 접속'] : ['이름', '아이디', '학교 · 학년', '담당 코치', '가입', '최근 접속'];
  return (
    <div style={css(`display: grid; grid-template-columns: minmax(0, 1fr) ${sel ? '340px' : '0px'}; gap: 18px; align-items: start`)}>
      <div style={css(card)}>
        <div style={css(`${small}; margin-bottom: 4px`)}>{isCoach ? '코치' : '회원'} {total}명</div>
        <input aria-label="검색" placeholder={isCoach ? '이름·코치ID 검색' : '이름·아이디·학교 검색'} value={q} onChange={e => setQ(e.target.value)} style={css(`${input}; width: 100%; box-sizing: border-box; margin-bottom: 12px`)} />
        <div style={css(`overflow-x: auto`)}><table style={css(`width: 100%; border-collapse: collapse; min-width: ${isCoach ? 560 : 680}px`)}>
          <thead><tr>{heads.map(h => <th key={h} style={css(th)}>{h}</th>)}</tr></thead>
          <tbody>{list.map(a => (
            <tr key={a.id} onClick={() => setSelId(a.id)} style={css(`cursor: pointer; background: ${a.id === selId ? '#F4F5F7' : '#fff'}`)}>
              <td style={css(`${td}; font-weight: 800`)}>{a.name || '(이름 없음)'}{a.terminated && <span style={css(`margin-left: 6px; font-size: 11px; font-weight: 900; color: ${C.red}`)}>해지</span>}{a.must_change_pw && <span style={css(`margin-left: 6px; font-size: 11px; font-weight: 800; color: ${C.mute}`)}>첫 로그인 전</span>}</td>
              {isCoach ? <>
                <td style={css(`${td}; font-weight: 900; letter-spacing: 1px`)}>{a.invite_code || a.login_id}</td>
                <td style={css(td)}>{accs.filter(s => s.role === 'student' && !s.terminated && coachIds(s).includes(a.id)).length}명</td>
              </> : <>
                <td style={css(td)}>{a.login_id}</td><td style={css(td)}>{a.school || '—'}</td>
                <td style={css(td)}>{coachIds(a).map(name).filter(Boolean).join(', ') || <span style={css(`color: ${C.red}`)}>미연결</span>}</td>
              </>}
              <td style={css(td)}>{a.created_at ? fmtWhen(a.created_at) : '—'}</td><td style={css(td)}>{fmtWhen(a.last_seen)}</td>
            </tr>))}
            {!list.length && <tr><td colSpan={heads.length} style={css(`${td}; text-align: center; color: ${C.sub}`)}>{q.trim() ? '맞는 계정이 없어요' : (isCoach ? '가입한 코치가 없어요' : '가입한 회원이 없어요')}</td></tr>}
          </tbody></table></div>
      </div>
      {sel && <Editor key={sel.id} a={sel} me={me} coaches={coaches} reload={reload} close={() => setSelId(null)} />}
    </div>
  );
}

function Editor({ a, me, coaches, reload, close }) {
  const [f, setF] = useState({ name: a.name || '', school: a.school || '', coach_id: a.coach_id || '', pw: '' });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [delAsk, setDelAsk] = useState(false);
  const run = async (fn, ok) => { setErr(''); setMsg(''); setBusy(true); try { await fn(); setMsg(ok); await reload(); } catch (e) { setErr(e.message); } setBusy(false); };
  const save = () => run(() => api.adminUpdateUser(a.id, { name: f.name, school: f.school, ...(a.role === 'student' ? { coach_id: f.coach_id || null } : {}) }), '저장했어요');
  const lab = css(`font-size: 11px; font-weight: 900; color: ${C.sub}; display: block; margin: 12px 0 2px`);
  const self = a.id === me.id;
  return (
    <div style={css(`${card}; position: sticky; top: 16px; display: flex; flex-direction: column; gap: 4px`)}>
      <div style={css(`${h2}`)}><span>{ROLE[a.role]} 계정</span><button style={css(btnText)} onClick={close} aria-label="닫기">닫기 ×</button></div>
      <div style={css(`font-size: 13px; font-weight: 700; color: ${C.sub}; margin-top: 8px`)}>아이디 <b style={css(`color: ${C.ink}`)}>{a.login_id}</b></div>
      <label style={lab} htmlFor="ae-name">이름</label><input id="ae-name" style={css(input)} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      {a.role === 'student' && <>
        <label style={lab} htmlFor="ae-school">학교 · 학년</label><input id="ae-school" style={css(input)} value={f.school} onChange={e => setF({ ...f, school: e.target.value })} />
        <label style={lab} htmlFor="ae-coach">담당 코치</label>
        <select id="ae-coach" style={css(`${input}; padding: 8px 0`)} value={f.coach_id} onChange={e => setF({ ...f, coach_id: e.target.value })}>
          <option value="">연결 안 함</option>{coaches.map(c => <option key={c.id} value={c.id}>{c.name} ({c.invite_code})</option>)}
        </select></>}
      {a.role === 'coach' && <div style={css(`font-size: 13px; font-weight: 700; margin-top: 10px`)}>코치ID <b style={css(`color: ${C.red}; letter-spacing: 1px`)}>{a.invite_code}</b></div>}
      <div style={css(`display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap`)}>
        <button style={css(btnDark)} disabled={busy} onClick={save}>저장</button>
        {a.role === 'student' && <a href={'#/planner/' + a.id} style={css(`${btn}; text-decoration: none; color: ${C.ink}`)}>플래너 보기</a>}
      </div>

      <div style={css(`border-top: 1px solid ${C.line}; margin-top: 12px; padding-top: 10px`)}>
        <button style={css(btn)} disabled={busy} onClick={() => run(() => api.adminResetPw(a.id), '비밀번호를 아이디(' + a.login_id + ')로 되돌렸어요. 다음 로그인 때 새로 정해요')}>비밀번호를 아이디로 초기화</button>
        <label style={lab} htmlFor="ae-pw">새 비밀번호로 바꾸기 (6자 이상)</label>
        <div style={css(`display: flex; gap: 8px; align-items: flex-end`)}>
          <input id="ae-pw" type="text" autoComplete="off" style={css(`${input}; flex: 1`)} value={f.pw} onChange={e => setF({ ...f, pw: e.target.value })} />
          <button style={css(btn)} disabled={busy || f.pw.length < 6} onClick={() => run(() => api.adminUserAction('reset_password', a.id, f.pw), '비밀번호를 바꿨어요. 회원에게 새 비밀번호를 알려 주세요').then(() => setF(x => ({ ...x, pw: '' })))}>바꾸기</button>
        </div>
      </div>

      {!self && <div style={css(`border-top: 1px solid ${C.line}; margin-top: 14px; padding-top: 10px`)}>
        {!delAsk ? <button style={css(`${btnText}; color: ${C.red}`)} onClick={() => setDelAsk(true)}>계정 삭제</button> :
          <div style={css(`display: flex; flex-direction: column; gap: 8px`)}>
            <div style={css(`font-size: 13px; font-weight: 700; line-height: 1.5`)}>{a.name} 계정과 {a.role === 'student' ? '플래너 기록 전부가' : '로그인 정보가'} 지워지고 되돌릴 수 없어요.{a.role === 'coach' ? ' 담당 학생들은 코치 미연결 상태가 돼요.' : ''}</div>
            <div style={css(`display: flex; gap: 8px`)}>
              <button style={css(`${btnDark}; background: ${C.red}; border-color: ${C.red}`)} disabled={busy} onClick={() => run(() => api.adminUserAction('delete_user', a.id), '삭제했어요').then(close)}>삭제하기</button>
              <button style={css(btn)} onClick={() => setDelAsk(false)}>취소</button>
            </div>
          </div>}
      </div>}
      <div style={css(`font-size: 13px; font-weight: 800; color: ${C.red}; min-height: 18px`)} role="alert">{err}</div>
      <div style={css(`font-size: 13px; font-weight: 800; color: #1F5FBF; min-height: 18px`)}>{msg}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- 명단 올리기 */
function Roster({ accs, reload }) {
  const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(''); const [done, setDone] = useState(null); const [file, setFile] = useState('');
  const pick = async e => {
    const fs = [...(e.target.files || [])]; e.target.value = ''; if (!fs.length) return;
    setErr(''); setDone(null); setRes(null); setFile(fs.map(f => f.name).join(', ')); setBusy(true); setProg('엑셀 읽는 중…');
    try {
      const [XLSX, { parseRoster }] = await Promise.all([import('@e965/xlsx'), import('../roster.js')]);
      const sheets = [];
      for (const f of fs) { const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); for (const n of wb.SheetNames) sheets.push(XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '', raw: false })); }
      const r = parseRoster(sheets);
      if (!r.members.length) throw new Error('공부9도 상품 줄을 찾지 못했어요. 상세실적 엑셀(코치·회원아이디·상품 칸)이 맞는지 확인해 주세요');
      const have = new Set(accs.map(a => a.login_id));
      setRes({ ...r, newCoaches: r.coaches.filter(c => !have.has(c.id)).length, newMembers: r.members.filter(m => !m.terminated && !have.has(m.id)).length, termNew: r.members.filter(m => m.terminated && !have.has(m.id)).length, multi: r.members.filter(m => !m.terminated && m.coaches.length > 1).length });
    } catch (x) { setErr(x.message); }
    setBusy(false); setProg('');
  };
  const run = async () => {
    setErr(''); setBusy(true);
    const all = [...res.coaches.map(c => ({ id: c.id, name: c.name, role: 'coach' })),
      ...res.members.map(m => ({ id: m.id, name: m.name, role: 'student', coach: m.coach, coaches: m.coaches, terminated: m.terminated }))];
    const sum = { new: 0, updated: 0, skipped: 0, terminated_skipped: 0 }; const N = 150;
    try {
      for (let i = 0; i < all.length; i += N) {
        setProg(`계정 만드는 중… ${Math.min(i + N, all.length)} / ${all.length}`);
        const d = await api.adminImport(all.slice(i, i + N));
        sum.new += d.new; sum.updated += d.updated; sum.skipped += d.skipped; sum.terminated_skipped += d.terminated_skipped || 0;
      }
      setDone(sum); setRes(null); await reload();
    } catch (x) { setErr(x.message + ' (다시 올리면 이어서 처리돼요)'); }
    setBusy(false); setProg('');
  };
  const term = res ? res.members.filter(m => m.terminated).length : 0;
  return (
    <div style={css(card)}>
      <div style={css(h2)}><span>명단 올리기</span><span style={css(small)}>상세실적 엑셀에서 '공부9도' 상품 회원과 담당 코치만 골라 계정을 만들어요</span></div>
      <div style={css(`font-size: 13px; font-weight: 600; color: ${C.sub}; line-height: 1.8; padding: 14px 0 6px`)}>
        · 코치 아이디는 코치ID, 회원 아이디는 회원아이디예요. 처음 비밀번호는 아이디와 같고, 첫 로그인 때 새로 정해요.<br />
        · 명단에 있는 사람만 로그인할 수 있어요. 이미 있는 계정은 이름·담당 코치·해지 여부만 바뀌고 비밀번호는 그대로예요.<br />
        · 공부9도 상품이 모두 휴회로 끝난 회원은 해지예요. 이미 해지 상태인 회원은 계정을 만들지 않아요. 계정이 있던 회원이 해지되면 계정과 기록은 남고 코치 화면에 '해지'로 표시돼요.<br />
        · 상품마다 담당 코치가 다르면 그 코치들이 모두 함께 관리해요.<br />
        · 매달 새 엑셀을 올리면 새 회원은 추가되고, 다시 입회한 회원은 해지 표시가 풀려요.<br />
        · <b style={css(`color: ${C.ink}`)}>부서별 상세실적(상상코칭부·코칭센터사업부) 파일은 한 번에 같이 골라 올려 주세요.</b> 두 부서에 모두 있는 회원의 담당 코치와 해지 여부를 함께 맞춰요.
      </div>
      <label style={css(`${btnDark}; display: inline-flex; align-items: center; margin-top: 8px; opacity: ${busy ? 0.5 : 1}`)}>
        엑셀 파일 고르기 (여러 개 가능)<input type="file" multiple accept=".xlsx,.xls" onChange={pick} disabled={busy} style={css(`position: absolute; left: -9999px`)} />
      </label>
      {file && <span style={css(`${small}; margin-left: 10px`)}>{file}</span>}
      {prog && <div style={css(`font-size: 14px; font-weight: 800; margin-top: 14px`)}>{prog}</div>}
      {res && <div style={css(`margin-top: 16px; border-top: 1.5px solid ${C.ink}`)}>
        <Row k="코치" v={`${res.coaches.length}명 (새 계정 ${res.newCoaches}명)`} />
        <Row k="회원" v={`${res.members.length}명 (새 계정 ${res.newMembers}명)`} />
        <Row k="그중 해지" v={<span style={css(`color: ${C.red}`)}>{term}명 (계정 없는 {res.termNew}명은 만들지 않음)</span>} />
        <Row k="코치 여러 명이 함께 관리" v={`${res.multi}명`} />
        <button style={css(`${btnDark}; margin-top: 14px; background: ${C.red}; border-color: ${C.red}`)} disabled={busy} onClick={run}>이대로 계정 만들기 · 갱신</button>
      </div>}
      {done && <div style={css(`font-size: 14px; font-weight: 800; color: #1F5FBF; margin-top: 14px`)}>끝났어요 · 새 계정 {done.new}개, 갱신 {done.updated}개{done.terminated_skipped ? `, 해지라 안 만듦 ${done.terminated_skipped}명` : ''}{done.skipped ? `, 건너뜀 ${done.skipped}개` : ''}</div>}
      <div style={css(`font-size: 13px; font-weight: 800; color: ${C.red}; min-height: 18px; margin-top: 8px`)} role="alert">{err}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- 의견 */
function FeedbackList({ list, reload }) {
  const [filter, setFilter] = useState('new');
  const [busy, setBusy] = useState(null); const [confirmDel, setConfirmDel] = useState(null);
  if (!list) return <div style={css(`padding: 60px; text-align: center; color: ${C.sub}; font-weight: 700`)}>불러오는 중…</div>;
  const shown = list.filter(f => filter === 'all' || (filter === 'new' ? !f.checked : f.checked));
  const act = async (f, chk, del) => { setBusy(f.id); try { await api.adminFeedbackUpdate(f.id, chk, del); await reload(); } catch (e) { alert(e.message); } setBusy(null); setConfirmDel(null); };
  const chip = k => css(`border: 0; border-radius: 999px; padding: 6px 14px; font-size: 13px; font-weight: 800; min-height: 32px; font-family: inherit; cursor: pointer; background: ${filter === k ? C.ink : C.bg}; color: ${filter === k ? '#fff' : C.ink}`);
  const n = k => list.filter(f => k === 'all' || (k === 'new' ? !f.checked : f.checked)).length;
  return (
    <div style={css(card)}>
      <div style={css(h2)}><span>베타 의견</span><span style={css(small)}>오른쪽 아래 ‘의견’ 버튼으로 들어온 의견이에요. 답장은 가지 않아요.</span></div>
      <div style={css(`display: flex; gap: 6px; margin: 14px 0 6px`)}>
        <button style={chip('new')} onClick={() => setFilter('new')}>새 의견 {n('new')}</button>
        <button style={chip('done')} onClick={() => setFilter('done')}>확인함 {n('done')}</button>
        <button style={chip('all')} onClick={() => setFilter('all')}>전체 {n('all')}</button>
      </div>
      {!shown.length && <div style={css(`padding: 40px 0; text-align: center; color: ${C.sub}; font-weight: 700; font-size: 14px`)}>{filter === 'new' ? '새로 들어온 의견이 없어요' : '의견이 없어요'}</div>}
      {shown.map(f => (
        <div key={f.id} style={css(`border-top: 1px solid ${C.line}; padding: 14px 2px; display: flex; gap: 14px; align-items: flex-start; opacity: ${f.checked ? 0.6 : 1}`)}>
          <div style={css(`flex: 1; min-width: 0`)}>
            <div style={css(`display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap`)}>
              <b style={css(`font-size: 14px`)}>{f.name || '이름 없음'}</b>
              <span style={css(small)}>{ROLE[f.role] || f.role} · {f.login_id}</span>
              <span style={css(`${small}; color: ${C.mute}`)}>{fmtWhen(f.created_at)} · {String(f.page || '').split(' · ')[0]} · {String(f.device || '').split(' · ')[0]}</span>
            </div>
            <div style={css(`margin-top: 6px; font-size: 14px; font-weight: 600; line-height: 1.65; white-space: pre-wrap; word-break: break-word`)}>{f.message}</div>
          </div>
          <div style={css(`display: flex; flex-direction: column; gap: 4px; align-items: flex-end; flex: 0 0 auto`)}>
            <button style={css(f.checked ? btn : btnDark)} disabled={busy === f.id} onClick={() => act(f, !f.checked, false)}>{f.checked ? '새 의견으로' : '확인함'}</button>
            <button style={css(`${btnText}; color: ${confirmDel === f.id ? C.red : C.mute}`)} disabled={busy === f.id} onClick={() => confirmDel === f.id ? act(f, false, true) : setConfirmDel(f.id)}>{confirmDel === f.id ? '한 번 더 눌러 삭제' : '삭제'}</button>
          </div>
        </div>))}
    </div>);
}
