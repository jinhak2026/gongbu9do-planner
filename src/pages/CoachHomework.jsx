// 코치 '과제' 화면: 확인할 과제 · 과제 주기 · 보낸 과제
import { useCallback, useEffect, useState } from 'react';
import { api } from '../backend.js';
import { css } from '../css.js';
import { today, shift } from '../stats.js';
import { Subj, SJ, HOW, ST, Due, Tab, isTodo, Given, Answer, Pick, uploadAll, BookPicker, wbOf, when } from '../homework.jsx';

const blank = () => ({ m: [], s: 'math', t: '', body: '', due: shift(today(), 3), how: 'file', book: '', auto: '', files: [] });
export function CoachNav({ on, n }) {
  const a = k => css(`display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; font-size: 15px; font-weight: 800; text-decoration: none; background: ${on === k ? '#1F2328' : '#fff'}; color: ${on === k ? '#fff' : '#1F2328'}`);
  return <nav aria-label="코치 메뉴" style={css(`display: flex`)}><a href="#/coach" aria-current={on === 'coach' ? 'page' : undefined} style={a('coach')}>회원 관리</a><a href="#/homework" aria-current={on === 'hw' ? 'page' : undefined} style={a('hw')}>과제{n > 0 && <span className="hwn">{n}</span>}</a></nav>;
}
export default function CoachHomework({ me }) {
  const [list, setList] = useState(null), [mem, setMem] = useState([]), [tab, setTab] = useState('check'), [sel, setSel] = useState(null), [msg, setMsg] = useState(''), [ready, setReady] = useState(true);
  const [f, setF] = useState(blank);
  const load = useCallback(async () => { try { setList(await api.homeworkCoach()); } catch (e) { setMsg(e.message); } }, []);
  useEffect(() => {
    load(); api.coachOverview(today()).then(L => setMem(L.filter(m => !m.terminated).sort((a, b) => a.name.localeCompare(b.name, 'ko')))).catch(e => setMsg(e.message));
    api.homeworkReady().then(setReady).catch(() => {});
    return api.subscribeHomework(null, load);
  }, [load]);
  const wait = (list || []).filter(h => h.status === 'sent').sort((a, b) => (a.sent_at < b.sent_at ? -1 : 1));
  const go = t => { setTab(t); setSel(null); setMsg(''); };
  return <div style={css(`font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; background: #F5F6F8; min-height: 100vh; box-sizing: border-box; padding: 24px 16px`)}>
    <div style={css(`max-width: 1200px; margin: 0 auto`)}>
      <header style={css(`display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin-bottom: 20px`)}>
        <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 40px; display: block`)} /><CoachNav on="hw" n={wait.length} />
        <span style={css(`margin-left: auto; font-size: 14px; font-weight: 800`)}>{me.name} 코치</span></header>
      <main className="hw">
        <div className="sub"><Tab on={tab === 'check'} pick={() => go('check')}>확인할 과제 {wait.length}</Tab><Tab on={tab === 'give'} pick={() => go('give')}>과제 주기</Tab><Tab on={tab === 'sent'} pick={() => go('sent')}>보낸 과제 {(list || []).length}</Tab></div>
        <p className="msg" role="status">{msg}</p>
        {tab === 'give' ? <Give {...{ f, setF, mem, ready, say: setMsg }} sent={async n => { await load(); setTab('sent'); setMsg(n + '명에게 과제를 보냈어요.'); window.scrollTo({ top: 0 }); }} />
          : !list ? <p className="empty">불러오는 중…</p>
          : tab === 'check' ? <Check {...{ wait, sel, setSel, load, say: setMsg }} /> : <Sent {...{ list, load, say: setMsg }} />}
      </main></div></div>;
}

const notes = {};
function Check({ wait, sel, setSel, load, say }) {
  const cur = wait.find(h => h.id === sel) || wait[0];
  return <div className={'two' + (sel && cur && cur.id === sel ? ' open' : '')}>
    <div className="list">{wait.map(h => <button key={h.id} className="row" aria-pressed={h === cur} onClick={() => { setSel(h.id); say(''); }}><span className="top"><strong>{h.name}</strong><Subj s={h.subject} /><span className="gray">{when(h.sent_at)}</span></span><b>{h.title}</b></button>)}
      {!wait.length && <p className="empty">확인할 과제가 없어요.</p>}</div>
    <div className="det">{cur && <One key={cur.id} h={cur} back={() => setSel(null)} say={say} done={async m => { setSel(null); await load(); say(m); window.scrollTo({ top: 0 }); }} />}</div></div>;
}
function One({ h, back, say, done }) {
  const [t, setT] = useState(notes[h.id] || ''), [busy, setBusy] = useState(false);
  const send = async ok => { setBusy(true); try { await api.homeworkCheck(h.id, ok, t); delete notes[h.id]; await done(h.name + ' 회원에게 ' + (ok ? '확인 완료로 보냈어요.' : '다시 하기로 보냈어요. 회원의 할 과제에 다시 나타나요.')); } catch (e) { await done(e.message); setBusy(false); } };
  return <><button className="txt back" onClick={back}>← 목록으로</button>
    <div className="top"><strong>{h.name}</strong><Subj s={h.subject} /><Due h={h} /></div><h2>{h.title}</h2>{h.body && <p className="desc gray">{h.body}</p>}
    <Answer h={h} openBook={() => { location.hash = '#/workbook/' + h.student_id + '/' + h.book; }} onErr={say} /><Given h={h} onErr={say} />
    <div className="g"><label htmlFor="hwnote">회원에게 한마디</label><textarea id="hwnote" className="sm" maxLength={2000} value={t} onChange={e => { notes[h.id] = e.target.value; setT(e.target.value); }} placeholder="다시 하기를 누를 때는 고칠 점을 꼭 적어 주세요" /></div>
    <div className="act"><button className="go" disabled={busy} onClick={() => send(true)}>확인 완료</button><button className="line" disabled={busy || !t.trim()} onClick={() => send(false)}>다시 하기</button></div></>;
}

function Give({ f, setF, mem, ready, say, sent }) {
  const [busy, setBusy] = useState(''), [pick, setPick] = useState(false), [q, setQ] = useState('');
  const set = p => setF(o => ({ ...o, ...p }));
  const how = k => { if (k === 'book') return setPick(true); set({ how: k, book: '', auto: '', t: f.t === f.auto ? '' : f.t }); };
  const book = a => { const t = "워크북 '" + a[1] + "' 작성하기"; set({ how: 'book', book: a[0], auto: t, s: 'etc', t: !f.t.trim() || f.t === f.auto ? t : f.t }); };
  const shown = mem.filter(m => !q.trim() || (m.name + (m.school || '')).includes(q.trim())), all = mem.length > 0 && f.m.length === mem.length;
  const noFile = f.how === 'file' && !ready;
  const can = f.m.length && f.t.trim() && f.due >= today() && !noFile && !busy;
  const send = async () => { setBusy('보내는 중…'); say('');
    try { const files = await uploadAll(f.files, setBusy); setBusy('보내는 중…');
      const n = await api.homeworkGive(f.m, { subject: f.s, title: f.t.trim(), body: f.body.trim(), due: f.due, how: f.how, book: f.book, files }); setF(blank()); await sent(n); }
    catch (e) { say(e.message); setBusy(''); window.scrollTo({ top: 0 }); } };
  return <div className="form">
    <div><fieldset className="g"><legend>누구에게</legend>
      {mem.length > 12 && <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="회원 이름, 학교로 찾기" aria-label="회원 찾기" style={{ marginBottom: 8 }} />}
      <div className="opt mem" style={{ marginTop: 0 }}>{!q.trim() && mem.length > 1 && <button aria-pressed={all} onClick={() => set({ m: all ? [] : mem.map(m => m.id) })}>모두</button>}
        {shown.map(m => <button key={m.id} aria-pressed={f.m.includes(m.id)} title={m.school} onClick={() => set({ m: f.m.includes(m.id) ? f.m.filter(x => x !== m.id) : [...f.m, m.id] })}>{m.name}</button>)}</div>
      {!mem.length && <p className="hint">담당 회원이 없어요.</p>}</fieldset>
      <fieldset className="g"><legend>과목</legend><div className="opt sj">{Object.keys(SJ).map(k => <button key={k} style={{ '--c': SJ[k][1] }} aria-pressed={f.s === k} onClick={() => set({ s: k })}>{SJ[k][0]}</button>)}</div></fieldset>
      <div className="g"><label htmlFor="hwt">과제</label><input type="text" id="hwt" value={f.t} maxLength={80} onChange={e => set({ t: e.target.value })} placeholder="예: 틀린 문제 다시 풀기" /></div>
      <div className="g"><h3>과제 파일</h3><Pick id="hwgive" value={f.files} set={v => set({ files: v })} label="눌러서 과제 파일 넣기" onMsg={say} off={!ready} /></div></div>
    <div><fieldset className="g"><legend>제출 방식</legend><div className="opt">{Object.keys(HOW).map(k => <button key={k} aria-pressed={f.how === k} onClick={() => how(k)}>{HOW[k][0]}</button>)}</div>
      <p className="hint">{noFile ? '파일 저장소를 연결한 뒤에 쓸 수 있어요. 지금은 다른 방식을 골라 주세요.' : f.how === 'book' ? <><strong style={{ color: '#1F2328' }}>{wbOf(f.book)[1]}</strong> · <button className="re" onClick={() => setPick(true)}>다시 고르기</button></> : HOW[f.how][1]}</p></fieldset>
      <div className="g"><label htmlFor="hwd">마감일</label><input type="date" id="hwd" value={f.due} min={today()} onChange={e => set({ due: e.target.value })} /></div>
      <div className="g"><label htmlFor="hwx">설명 (선택)</label><textarea className="sm" id="hwx" maxLength={2000} value={f.body} onChange={e => set({ body: e.target.value })} placeholder="범위나 올리는 방법" /></div>
      <div className="act"><button className="go" disabled={!can} onClick={send}>과제 보내기</button><span className="gray" role="status">{busy || (f.m.length ? f.m.length + '명에게 보내요' : '회원을 골라 주세요')}</span></div></div>
    {pick && <BookPicker value={f.book} pick={book} close={() => setPick(false)} />}
  </div>;
}

function Sent({ list, load, say }) {
  const [arm, setArm] = useState(null), O = { redo: 0, todo: 0, sent: 1, ok: 2 };
  const del = async h => { if (arm !== h.id) return setArm(h.id); setArm(null); try { await api.homeworkCancel(h.id); say('과제를 취소했어요.'); } catch (e) { say(e.message); } load(); };
  if (!list.length) return <p className="empty">아직 보낸 과제가 없어요.</p>;
  return [...list].sort((a, b) => O[a.status] - O[b.status] || (a.due < b.due ? -1 : a.due > b.due ? 1 : b.id - a.id)).map(h => <div className="sent" key={h.id}><strong>{h.name}</strong><span><Subj s={h.subject} /> {h.title}</span><Due h={h} /><span className={ST[h.status][1]} style={{ fontWeight: 800 }}>{ST[h.status][0]}</span>
    <span>{isTodo(h) && <button className="txt" onClick={() => del(h)}>{arm === h.id ? <span className="red">한 번 더</span> : '취소'}</button>}</span></div>);
}
