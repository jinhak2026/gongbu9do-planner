// 회원 플래너의 '과제' 탭. 코치가 회원 플래너를 볼 때는 읽기만 함
import { useEffect, useState } from 'react';
import { api } from './backend.js';
import { Subj, Due, HOW, Tab, isTodo, Given, BookBox, Answer, Pick, uploadAll } from './homework.jsx';

const drafts = {}; // 쓰던 내용은 다른 탭에 다녀와도 남음 (과제 번호별)
export default function HomeworkTab({ list, sel, setSel, reload, readOnly, bookHref, studentId, error }) {
  const cur0 = (list || []).find(h => h.id === sel);
  const [tab, setTab] = useState(cur0 && !isTodo(cur0) ? cur0.status : 'todo');
  const [msg, setMsg] = useState('');
  const open = (list || []).filter(isTodo).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.id - b.id));
  const L = { todo: open, sent: (list || []).filter(h => h.status === 'sent'), ok: (list || []).filter(h => h.status === 'ok') };
  const cur = L[tab].find(h => h.id === sel) || L[tab][0];
  const go = t => { setTab(t); setSel(null); setMsg(''); };
  const book = id => { location.hash = bookHref + '/' + id; };
  const act = async (fn, after, m) => { try { await fn(); await reload(); after && after(); setMsg(m); } catch (e) { setMsg(e.message); reload(); } };
  return <section className="hw" aria-label="과제">
    <div className="sub"><Tab on={tab === 'todo'} pick={() => go('todo')}>할 과제 {L.todo.length}</Tab><Tab on={tab === 'sent'} pick={() => go('sent')}>제출한 과제 {L.sent.length}</Tab><Tab on={tab === 'ok'} pick={() => go('ok')}>확인 완료 {L.ok.length}</Tab></div>
    <p className="msg" role="status">{msg || error}</p>
    {!list ? <p className="empty">{error ? '' : '불러오는 중…'}</p> : <div className={'two' + (sel && cur && cur.id === sel ? ' open' : '')}>
      <div className="list">{L[tab].map(h => <button key={h.id} className="row" aria-pressed={h === cur} onClick={() => { setSel(h.id); setMsg(''); }}>
        <span className="top"><Subj s={h.subject} /><span className="gray">{HOW[h.how][0]}</span>{h.status === 'redo' && <span className="red">다시 하기</span>}<Due h={h} /></span><b>{h.title}</b>
        {h.files.length > 0 && isTodo(h) && <span className="gray" style={{ fontSize: 13 }}>받을 파일 {h.files.length}개</span>}</button>)}
        {!L[tab].length && <p className="empty">{{ todo: '할 과제가 없어요.', sent: '선생님이 확인하기 전인 과제가 없어요.', ok: '확인 완료된 과제가 없어요.' }[tab]}</p>}</div>
      <div className="det">{cur && <><button className="txt back" onClick={() => setSel(null)}>← 목록으로</button>
        <div className="top"><Subj s={cur.subject} /><Due h={cur} /></div><h2>{cur.title}</h2>
        {cur.body && <p className="desc">{cur.body}</p>}
        {cur.note && cur.status !== 'sent' && <div className="note"><b>선생님 한마디</b>{cur.note}</div>}
        <Given h={cur} onErr={setMsg} />
        {!isTodo(cur) ? <Answer h={cur} openBook={() => book(cur.book)} onErr={setMsg} />
          : readOnly ? <p className="hint" style={{ marginTop: 36 }}>회원이 아직 제출하지 않았어요.</p>
          : <Form key={cur.id + cur.status} h={cur} studentId={studentId} openBook={() => book(cur.book)} say={setMsg}
            send={async a => { await api.homeworkSubmit(cur.id, a); delete drafts[cur.id]; await reload(); setSel(null); setMsg('제출했어요. 플래너의 할 일도 완료로 체크됐어요.'); window.scrollTo({ top: 0 }); }} />}
        {cur.status === 'sent' && !readOnly && <div className="act"><button className="line" onClick={() => act(() => { drafts[cur.id] = { ...cur.answer, ck: true }; return api.homeworkUndo(cur.id); }, () => { setTab('todo'); setSel(cur.id); }, '제출을 취소했어요. 고친 뒤 다시 제출해 주세요.')}>제출 취소하고 고치기</button></div>}
      </>}</div></div>}
  </section>;
}

function Form({ h, studentId, openBook, send, say }) {
  // '다시 하기'면 전에 낸 글을 이어서 고칠 수 있게 채워 둠. 완료 체크는 새로
  const [d, setD] = useState(() => drafts[h.id] || (h.status === 'redo' ? { ...h.answer, memo: '', ck: false } : {}));
  const [busy, setBusy] = useState(''), [ready, setReady] = useState(true), [wrote, setWrote] = useState(null);
  const set = p => setD(o => (drafts[h.id] = { ...o, ...p }));
  useEffect(() => { if (h.how === 'file') api.homeworkReady().then(setReady).catch(() => {}); if (h.how === 'book') api.loadWorkbook(studentId).then(r => setWrote(Object.keys(r[h.book] || {}).length > 0)).catch(() => {}); }, []);
  const files = d.files || [];
  const can = { file: files.length > 0, text: !!(d.text || '').trim(), link: /^https?:\/\/\S+\.\S+$/i.test((d.link || '').trim()), check: !!d.ck, book: true }[h.how];
  const submit = async () => { setBusy('제출하는 중…'); say('');
    try { const ids = h.how === 'file' ? await uploadAll(files, setBusy) : []; setBusy('제출하는 중…'); await send({ text: d.text, link: (d.link || '').trim(), memo: d.memo, files: ids }); }
    catch (e) { say(e.message); setBusy(''); window.scrollTo({ top: 0 }); } };
  return <>
    {h.how === 'file' && <div className="g"><h3>{h.files.length ? '작성한 파일 올리기' : '파일 올리기'}</h3><Pick id="hwfile" value={files} set={v => set({ files: v })} label="눌러서 파일 고르기" onMsg={say} off={!ready} /></div>}
    {h.how === 'text' && <div className="g"><label htmlFor="hwtext">글 쓰기</label><textarea id="hwtext" value={d.text || ''} maxLength={20000} onChange={e => set({ text: e.target.value })} placeholder="여기에 써 주세요" /></div>}
    {h.how === 'link' && <div className="g"><label htmlFor="hwlink">링크 붙여 넣기</label><input id="hwlink" type="url" value={d.link || ''} onChange={e => set({ link: e.target.value })} placeholder="https://" /><p className="hint">https:// 로 시작하는 주소를 넣어 주세요.</p></div>}
    {h.how === 'check' && <div className="g"><h3>완료 체크</h3><div className="opt"><button aria-pressed={!!d.ck} onClick={() => set({ ck: !d.ck })}>{d.ck ? '✓' : '□'} 완료했어요</button></div></div>}
    {h.how === 'book' && <div className="g"><h3>워크북 작성</h3><BookBox id={h.book} label="워크북 열기" open={openBook} /><p className="hint">{wrote == null ? '' : wrote ? '작성한 내용이 있어요. 다 썼으면 제출해 주세요.' : '아직 작성한 내용이 없어요. 워크북을 쓴 뒤에 제출해 주세요.'}</p></div>}
    <div className="g"><label htmlFor="hwmemo">질문 &amp; MEMO</label><textarea id="hwmemo" className="sm" value={d.memo || ''} maxLength={2000} onChange={e => set({ memo: e.target.value })} placeholder="어려웠던 점이나 질문" /></div>
    <div className="act"><button className="go" disabled={!can || !!busy} onClick={submit}>제출하기</button><span className="gray" role="status">{busy}</span></div>
  </>;
}
