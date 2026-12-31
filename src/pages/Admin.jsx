// 관리자 페이지: 사용현황 대시보드 · 계정 관리 · 코치ID 관리
import { useEffect, useState } from 'react';
import { api } from '../backend.js';
import { css } from '../css.js';
import { today, parse } from '../stats.js';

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

export default function Admin({ me }) {
  const [tab, setTab] = useState(() => (/drive-/.test(location.hash) ? 'drive' : 'dash'));
  const [err, setErr] = useState('');
  const [fb, setFb] = useState(null);
  const loadFb = async () => { try { setFb(await api.adminFeedback()); } catch (e) { setFb(f => f || []); setErr(e.message); } };
  useEffect(() => { loadFb(); const iv = setInterval(loadFb, 60000); return () => clearInterval(iv); }, []);
  const newFb = (fb || []).filter(f => !f.checked).length;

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
          <button style={tabBtn('drive')} onClick={() => setTab('drive')} aria-selected={tab === 'drive'}>과제 저장소</button>
          <button style={tabBtn('fb')} onClick={() => { setTab('fb'); loadFb(); }} aria-selected={tab === 'fb'}>의견{newFb > 0 && <span style={css(`margin-left: 6px; background: ${C.red}; color: #fff; border-radius: 999px; padding: 1px 7px; font-size: 11px`)}>{newFb}</span>}</button>
        </div>
        <div style={css(`flex: 1`)} />
        <button style={css(btnText)} onClick={() => api.signOut()}>로그아웃</button>
      </div>
      {err && <div style={css(`color: ${C.red}; font-weight: 800; font-size: 14px`)} role="alert">{err}</div>}
      {tab === 'drive' ? <Drive /> : tab === 'fb' ? <FeedbackList list={fb} reload={loadFb} />
        : tab === 'dash' ? <Dashboard setErr={setErr} />
        : tab === 'stu' ? <Accounts key="stu" role="student" me={me} />
        : tab === 'coach' ? <Accounts key="coach" role="coach" me={me} />
        : <Roster />}
    </div></div>
  );
}

/* ---------------------------------------------------------------- 과제 저장소 (구글 드라이브) */
function Drive() {
  const [d, setD] = useState(null), [err, setErr] = useState(''), [arm, setArm] = useState(false);
  const back = /drive-(ok|fail)/.exec(location.hash);
  useEffect(() => { api.driveStatus().then(setD).catch(e => setErr(e.message)); }, []);
  const connect = async () => { if (d.state !== 'off' && !arm) { setArm(true); return; } try { location.href = await api.driveConnect(); } catch (e) { setErr(e.message); } };
  const gb = n => (Number(n) / 1073741824).toFixed(1) + 'GB';
  return (
    <div style={css(card)}>
      <div style={css(h2)}><span>과제 저장소</span></div>
      <div style={css(`padding: 18px 0 6px; font-size: 15px; font-weight: 600; line-height: 1.7`)}>
        {err ? <span role="alert" style={css(`color: ${C.red}; font-weight: 800`)}>{err}</span> : !d ? '확인하는 중…'
          : d.state === 'on' ? <><b>구글 드라이브가 연결돼 있어요.</b><br />{d.email} · {d.limit ? gb(d.usage) + ' 사용 / 전체 ' + gb(d.limit) : gb(d.usage) + ' 사용'}<br /><span style={css(small)}>과제 파일은 이 드라이브의 '공부9도 과제' 폴더에 저장돼요. 폴더 안의 파일을 지우면 플래너에서도 볼 수 없어요.</span></>
          : d.state === 'off' ? '아직 연결하지 않았어요. 연결하면 코치와 회원이 과제 파일을 올릴 수 있어요.'
          : d.state === 'broken' ? <b style={css(`color: ${C.red}`)}>구글 드라이브 연결이 끊겼어요. 같은 계정으로 다시 연결해 주세요.</b>
          : '서버에 구글 연결 정보가 아직 없어요.'}
        {back && back[1] === 'fail' && <div style={css(`color: ${C.red}; font-weight: 800`)}>연결하지 못했어요. 다시 해 주세요. 구글 화면에서 드라이브 권한에 체크해야 해요.</div>}
      </div>
      {d && !err && d.state !== 'nokey' && <button style={css(d.state === 'on' ? btn : btnDark)} onClick={connect}>{arm ? '한 번 더 누르면 연결 화면이 열려요' : d.state === 'off' ? '구글 드라이브 연결' : '다시 연결'}</button>}
      {arm && <div style={css(`${small}; margin-top: 8px`)}>다른 구글 계정으로 바꾸면 전에 올린 과제 파일은 볼 수 없어요.</div>}
    </div>);
}

/* ---------------------------------------------------------------- 사용현황 */
const Loading = () => <div style={css(`padding: 60px; text-align: center; color: ${C.sub}; font-weight: 700`)}>불러오는 중…</div>;
function Dashboard({ setErr }) {
  const [o, setO] = useState(null);
  const T = today();
  useEffect(() => {
    const load = async () => { try { setO(await api.adminOverview()); setErr(''); } catch (e) { setErr(e.message); } };
    load(); const iv = setInterval(load, 60000); return () => clearInterval(iv);
  }, []);
  if (!o) return <Loading />;
  const series = o.series || [];
  const max = Math.max(1, ...series.map(x => x.v));
  const tile = (label, value, sub, red) => (
    <div style={css(`flex: 1 1 150px; border-top: 2px solid ${C.ink}; padding: 12px 2px 4px`)}>
      <div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1px; color: ${C.sub}`)}>{label}</div>
      <div style={css(`font-size: 30px; font-weight: 900; letter-spacing: -1px; margin-top: 4px; color: ${red ? C.red : C.ink}; font-variant-numeric: tabular-nums`)}>{value}</div>
      <div style={css(small)}>{sub}</div>
    </div>);
  return (<>
    <div style={css(card)}>
      <div style={css(`display: flex; gap: 18px; flex-wrap: wrap`)}>
        {tile('전체 회원', o.students + o.coaches, `학생 ${o.students} · 코치 ${o.coaches}` + (o.terminated ? ` · 해지 ${o.terminated}` : ''))}
        {tile('오늘 접속', o.visitToday, `최근 7일 ${o.visitWeek}명 · 30일 ${o.visitMonth}명`, true)}
        {tile('아직 첫 로그인 전', o.neverIn + '명', '처음 비밀번호를 안 바꾼 학생')}
        {tile('이번 주 새 계정', o.newWeek, '최근 7일')}
      </div>
    </div>

    <div style={css(card)}>
      <div style={css(h2)}><span>최근 14일 접속</span><span style={css(small)}>하루 접속한 사람 수</span></div>
      <div style={css(`display: grid; grid-template-columns: repeat(14, 1fr); gap: 6px; align-items: end; height: 170px; padding-top: 16px`)}>
        {series.map(x => (
          <div key={x.k} title={`${fmtDay(x.k)} · 접속 ${x.v}명`} style={css(`display: flex; align-items: flex-end; justify-content: center; height: 100%`)}>
            <Bar h={x.v / max} c={C.ink} n={x.v} />
          </div>))}
      </div>
      <div style={css(`display: grid; grid-template-columns: repeat(14, 1fr); gap: 6px; border-top: 1px solid ${C.ink}; padding-top: 6px`)}>
        {series.map(x => <div key={x.k} style={css(`text-align: center; font-size: 11px; font-weight: 800; color: ${x.k === T ? C.red : C.sub}`)}>{fmtDay(x.k)}</div>)}
      </div>
    </div>
  </>);
}
const Bar = ({ h, c, n }) => (
  <div style={css(`flex: 0 1 14px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%`)}>
    {n > 0 && <div style={css(`font-size: 10px; font-weight: 800; color: ${C.sub}`)}>{n}</div>}
    <div style={css(`width: 100%; height: ${Math.max(n ? 3 : 0, h * 130)}px; background: ${c}; border-radius: 3px 3px 0 0`)} />
  </div>);
const Row = ({ k, v }) => (
  <div style={css(`display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.line}; font-size: 14px; font-weight: 700`)}><span>{k}</span><span style={css(`font-weight: 900`)}>{v}</span></div>);

/* ---------------------------------------------------------------- 회원 · 코치 관리 */
const PER = 50;
function Accounts({ me, role }) {
  const [q, setQ] = useState(''); const [qq, setQq] = useState(''); const [pg, setPg] = useState(0);
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [selId, setSelId] = useState(null);
  const [sort, setSort] = useState({ k: 'name', d: false });
  const isCoach = role === 'coach';
  useEffect(() => { const t = setTimeout(() => { setQq(q.trim()); setPg(0); }, 300); return () => clearTimeout(t); }, [q]);
  const reload = async () => { try { setData(await api.adminList(role, qq, pg * PER, PER, sort.k, sort.d)); setErr(''); } catch (e) { setErr(e.message); setData(d => d || { rows: [], total: 0, found: 0 }); } };
  useEffect(() => { reload(); }, [qq, pg, sort]);
  if (!data) return <Loading />;
  const list = data.rows; const total = data.total; const pages = Math.max(1, Math.ceil(data.found / PER));
  const sel = list.find(a => a.id === selId);
  const heads = isCoach ? ['이름', '코치ID (아이디)', '담당 학생', '가입', '최근 접속'] : ['이름', '아이디', '학교 · 학년', '담당 코치', '가입', '최근 접속'];
  const SORTK = { '이름': 'name', '최근 접속': 'last_seen' };
  // 최근 접속은 처음 누르면 최신순, 이름은 가나다순부터
  const sortBy = k => { setPg(0); setSort(s => s.k === k ? { k, d: !s.d } : { k, d: k === 'last_seen' }); };
  const pBtn = d => css(`${btn}; padding: 4px 12px; min-height: 30px; ${d ? `opacity: .35; cursor: default` : ''}`);
  return (
    <div style={css(`display: grid; grid-template-columns: minmax(0, 1fr) ${sel ? '340px' : '0px'}; gap: 18px; align-items: start`)}>
      <div style={css(card)}>
        <div style={css(`${small}; margin-bottom: 4px`)}>{isCoach ? '코치' : '회원'} {total}명{qq && ` · 검색 결과 ${data.found}명`}</div>
        {err && <div style={css(`color: ${C.red}; font-weight: 800; font-size: 13px`)} role="alert">{err}</div>}
        <input aria-label="검색" placeholder={isCoach ? '이름·코치ID 검색' : '이름·아이디·학교 검색'} value={q} onChange={e => setQ(e.target.value)} style={css(`${input}; width: 100%; box-sizing: border-box; margin-bottom: 12px`)} />
        <div style={css(`overflow-x: auto`)}><table style={css(`width: 100%; border-collapse: collapse; min-width: ${isCoach ? 560 : 680}px`)}>
          <thead><tr>{heads.map(h => { const k = SORTK[h]; if (!k) return <th key={h} style={css(th)}>{h}</th>;
            const on = sort.k === k;
            return <th key={h} style={css(th)} aria-sort={on ? (sort.d ? 'descending' : 'ascending') : 'none'}>
              <button onClick={() => sortBy(k)} style={css(`border: 0; background: transparent; padding: 0; font: inherit; color: ${on ? C.ink : 'inherit'}; cursor: pointer; display: inline-flex; align-items: center; gap: 3px`)}>
                {h}<span style={css(`font-size: 10px; opacity: ${on ? 1 : 0.35}`)}>{on ? (sort.d ? '▼' : '▲') : '↕'}</span>
              </button></th>; })}</tr></thead>
          <tbody>{list.map(a => (
            <tr key={a.id} onClick={() => setSelId(a.id)} style={css(`cursor: pointer; background: ${a.id === selId ? '#F4F5F7' : '#fff'}`)}>
              <td style={css(`${td}; font-weight: 800`)}>{a.name || '(이름 없음)'}{a.terminated && <span style={css(`margin-left: 6px; font-size: 11px; font-weight: 900; color: ${C.red}`)}>해지</span>}{a.must_change_pw && <span style={css(`margin-left: 6px; font-size: 11px; font-weight: 800; color: ${C.mute}`)}>첫 로그인 전</span>}</td>
              {isCoach ? <>
                <td style={css(`${td}; font-weight: 900; letter-spacing: 1px`)}>{a.invite_code || a.login_id}</td>
                <td style={css(td)}>{a.students || 0}명</td>
              </> : <>
                <td style={css(td)}>{a.login_id}</td><td style={css(td)}>{a.school || '—'}</td>
                <td style={css(td)}>{a.coach_names || <span style={css(`color: ${C.red}`)}>미연결</span>}</td>
              </>}
              <td style={css(td)}>{a.created_at ? fmtWhen(a.created_at) : '—'}</td><td style={css(td)}>{fmtWhen(a.last_seen)}</td>
            </tr>))}
            {!list.length && <tr><td colSpan={heads.length} style={css(`${td}; text-align: center; color: ${C.sub}`)}>{qq ? '맞는 계정이 없어요' : (isCoach ? '가입한 코치가 없어요' : '가입한 회원이 없어요')}</td></tr>}
          </tbody></table></div>
        {pages > 1 && <div style={css(`display: flex; justify-content: center; align-items: center; gap: 8px; margin-top: 14px; flex-wrap: wrap`)}>
          <button style={pBtn(pg === 0)} disabled={pg === 0} onClick={() => setPg(0)} aria-label="첫 페이지">«</button>
          <button style={pBtn(pg === 0)} disabled={pg === 0} onClick={() => setPg(pg - 1)} aria-label="이전 페이지">‹</button>
          <span style={css(`font-size: 13px; font-weight: 800; min-width: 90px; text-align: center; font-variant-numeric: tabular-nums`)}>{pg + 1} / {pages}</span>
          <button style={pBtn(pg >= pages - 1)} disabled={pg >= pages - 1} onClick={() => setPg(pg + 1)} aria-label="다음 페이지">›</button>
          <button style={pBtn(pg >= pages - 1)} disabled={pg >= pages - 1} onClick={() => setPg(pages - 1)} aria-label="마지막 페이지">»</button>
        </div>}
      </div>
      {sel && <Editor key={sel.id} a={sel} me={me} reload={reload} close={() => setSelId(null)} />}
    </div>
  );
}

function Editor({ a, me, reload, close }) {
  const [coaches, setCoaches] = useState([]);
  useEffect(() => { if (a.role === 'student') api.adminCoachOptions().then(setCoaches).catch(() => {}); }, [a.id]);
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
          <option value="">연결 안 함</option>{a.coach_id && !coaches.some(c => c.id === a.coach_id) && <option value={a.coach_id}>{a.coach_names || '현재 코치'}</option>}{coaches.map(c => <option key={c.id} value={c.id}>{c.name} ({c.invite_code})</option>)}
        </select></>}
      {a.role === 'coach' && <div style={css(`font-size: 13px; font-weight: 700; margin-top: 10px`)}>코치ID <b style={css(`color: ${C.red}; letter-spacing: 1px`)}>{a.invite_code}</b></div>}
      <div style={css(`display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap`)}>
        <button style={css(btnDark)} disabled={busy} onClick={save}>저장</button>
        {a.role === 'student' && <a href={'#/workbook/' + a.id} style={css(`${btn}; text-decoration: none; color: ${C.ink}; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box`)}>워크북 열기</a>}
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
function Roster() {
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
      setProg('이미 있는 계정 확인 중…');
      const ids = [...new Set([...r.coaches.map(c => c.id), ...r.members.map(m => m.id)])]; const have = new Set();
      for (let i = 0; i < ids.length; i += 2000) (await api.adminKnownLogins(ids.slice(i, i + 2000))).forEach(x => have.add(x));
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
      setDone(sum); setRes(null);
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
  const [edit, setEdit] = useState(null); const [draft, setDraft] = useState('');
  const saveReply = async (f, txt) => { setBusy(f.id); try { await api.adminFeedbackReply(f.id, txt); setEdit(null); setDraft(''); await reload(); } catch (e) { alert(e.message); } setBusy(null); };
  if (!list) return <div style={css(`padding: 60px; text-align: center; color: ${C.sub}; font-weight: 700`)}>불러오는 중…</div>;
  const shown = list.filter(f => filter === 'all' || (filter === 'new' ? !f.checked : f.checked));
  const act = async (f, chk, del) => { setBusy(f.id); try { await api.adminFeedbackUpdate(f.id, chk, del); await reload(); } catch (e) { alert(e.message); } setBusy(null); setConfirmDel(null); };
  const chip = k => css(`border: 0; border-radius: 999px; padding: 6px 14px; font-size: 13px; font-weight: 800; min-height: 32px; font-family: inherit; cursor: pointer; background: ${filter === k ? C.ink : C.bg}; color: ${filter === k ? '#fff' : C.ink}`);
  const n = k => list.filter(f => k === 'all' || (k === 'new' ? !f.checked : f.checked)).length;
  return (
    <div style={css(card)}>
      <div style={css(h2)}><span>베타 의견</span><span style={css(small)}>오른쪽 아래 ‘의견’ 버튼으로 들어온 의견이에요. 답변을 쓰면 보낸 사람이 ‘의견’ 창의 ‘내 의견’에서 읽을 수 있어요.</span></div>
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
            {edit === f.id ? (
              <div style={css(`margin-top: 10px`)}>
                <label htmlFor={'rp' + f.id} style={css(`font-size: 11px; font-weight: 900; color: ${C.sub}`)}>답변</label>
                <textarea id={'rp' + f.id} value={draft} maxLength={3000} autoFocus onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && draft.trim()) saveReply(f, draft); }}
                  placeholder="보낸 사람에게 보일 답변을 적어요"
                  style={css(`display: block; width: 100%; box-sizing: border-box; margin-top: 4px; min-height: 90px; resize: vertical; border: 1px solid #D5D8DD; border-radius: 10px; padding: 10px 12px; font-family: inherit; font-size: 14px; line-height: 1.6; color: ${C.ink}`)} />
                <div style={css(`display: flex; gap: 6px; margin-top: 8px; justify-content: flex-end`)}>
                  {f.reply && <button style={css(`${btnText}; color: ${C.red}; margin-right: auto`)} disabled={busy === f.id} onClick={() => saveReply(f, '')}>답변 지우기</button>}
                  <button style={css(btn)} onClick={() => { setEdit(null); setDraft(''); }}>취소</button>
                  <button style={css(btnDark)} disabled={busy === f.id || !draft.trim()} onClick={() => saveReply(f, draft)}>{busy === f.id ? '저장 중…' : '답변 보내기'}</button>
                </div>
              </div>
            ) : f.reply ? (
              <div style={css(`margin-top: 10px; background: ${C.bg}; border-radius: 10px; padding: 10px 12px`)}>
                <div style={css(`display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: 11px; font-weight: 900`)}>
                  <span>답변</span><span style={css(`color: ${C.mute}; font-weight: 800`)}>{f.replied_by ? f.replied_by + ' · ' : ''}{fmtWhen(f.replied_at)} · {f.reply_seen ? '읽음' : '아직 안 읽음'}</span>
                </div>
                <div style={css(`margin-top: 4px; font-size: 13px; font-weight: 600; line-height: 1.6; white-space: pre-wrap; word-break: break-word`)}>{f.reply}</div>
              </div>
            ) : null}
          </div>
          <div style={css(`display: flex; flex-direction: column; gap: 4px; align-items: flex-end; flex: 0 0 auto`)}>
            {edit !== f.id && <button style={css(btn)} disabled={busy === f.id || !f.user_id && f.user_id !== undefined} onClick={() => { setEdit(f.id); setDraft(f.reply || ''); }}>{f.reply ? '답변 고치기' : '답변 쓰기'}</button>}
            <button style={css(f.checked ? btn : btnDark)} disabled={busy === f.id} onClick={() => act(f, !f.checked, false)}>{f.checked ? '새 의견으로' : '확인함'}</button>
            <button style={css(`${btnText}; color: ${confirmDel === f.id ? C.red : C.mute}`)} disabled={busy === f.id} onClick={() => confirmDel === f.id ? act(f, false, true) : setConfirmDel(f.id)}>{confirmDel === f.id ? '한 번 더 눌러 삭제' : '삭제'}</button>
          </div>
        </div>))}
    </div>);
}
