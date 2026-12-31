// 과제: 회원 화면과 코치 화면이 같이 쓰는 조각들
import { useEffect, useRef, useState } from 'react';
import { api } from './backend.js';
import { today, parse } from './stats.js';
import './homework.css';

/* global __WB__ */
export const WB = __WB__; // [[묶음 이름, [[번호, 이름, 설명], …]], …]
export const wbOf = id => WB.flatMap(g => g[1]).find(a => a[0] === id) || [id, '워크북 활동', ''];
export const SJ = { kor: ['국어', '#FFD9DE'], math: ['수학', '#D6E8FF'], eng: ['영어', '#D5F3E1'], sci: ['과학', '#E8E0FF'], soc: ['사회', '#FFF1C4'], etc: ['기타', '#FFE4D1'] };
export const HOW = {
  file: ['파일', '사진, PDF, 한글 파일, 녹음을 올려요.'], text: ['글', '플래너 화면에 바로 글을 써서 제출해요.'],
  link: ['링크', '유튜브 영상이나 문서의 주소를 붙여 넣어요.'], check: ['완료 체크', '제출할 것 없이 완료했다고 체크만 해요.'], book: ['워크북', '고른 워크북 활동을 작성하고 제출해요.'] };
export const ST = { todo: ['미제출', 'gray'], sent: ['확인 전', ''], redo: ['다시 하기', 'red'], ok: ['확인 완료', 'gray'] };
export const isTodo = h => h.status === 'todo' || h.status === 'redo';
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const MAXF = 5, MAXB = 20 * 1024 * 1024;

const left = k => Math.round((parse(k) - parse(today())) / 864e5);
export const dt = k => { const d = parse(k); return (d.getMonth() + 1) + '.' + d.getDate() + ' (' + DOW[d.getDay()] + ')'; };
export const when = iso => { if (!iso) return ''; const d = new Date(iso), n = new Date(); const hm = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  return (d.toDateString() === n.toDateString() ? '오늘' : (d.getMonth() + 1) + '.' + d.getDate()) + ' ' + hm; };
const size = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + 'KB' : (b / 1048576).toFixed(1) + 'MB';
const isPic = f => /^image\/(jpeg|png|gif|webp)$/.test(f.type || '');

export const Subj = ({ s }) => <span className="s" style={{ background: SJ[s][1] }}>{SJ[s][0]}</span>;
export function Due({ h }) {
  const n = left(h.due), open = isTodo(h);
  return <span className={open && n <= 0 ? 'red' : 'gray'}>{dt(h.due)}{open ? ' · ' + (n < 0 ? -n + '일 지남' : n ? 'D-' + n : '오늘까지') : ''}</span>;
}
export const Tab = ({ on, pick, children }) => <button aria-current={on ? 'page' : undefined} onClick={pick}>{children}</button>;

// 받은 파일은 화면을 보는 동안만 기억해서 같은 사진을 두 번 받지 않음
const blobs = new Map();
const blobOf = f => {
  if (!blobs.has(f.id)) blobs.set(f.id, api.homeworkFile(f.id).then(b => URL.createObjectURL(new Blob([b], { type: f.type || 'application/octet-stream' }))).catch(e => { blobs.delete(f.id); throw e; }));
  return blobs.get(f.id);
};
async function saveFile(f) { const a = document.createElement('a'); a.href = await blobOf(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }

function Pic({ f, onErr }) {
  const [src, setSrc] = useState(''), [bad, setBad] = useState('');
  useEffect(() => { let off = false; blobOf(f).then(u => !off && setSrc(u)).catch(e => !off && setBad(e.message)); return () => { off = true; }; }, [f.id]);
  if (bad) return <p className="hint">{f.name}: {bad}</p>;
  if (!src) return <p className="hint">사진 불러오는 중…</p>;
  return <button className="big" title="눌러서 저장하기" onClick={() => saveFile(f).catch(e => onErr(e.message))}><img src={src} alt={f.name} /></button>;
}
export function FileRows({ files, onErr }) {
  const [busy, setBusy] = useState('');
  const get = async f => { setBusy(f.id); try { await saveFile(f); } catch (e) { onErr(e.message); } setBusy(''); };
  return <div className="files">{files.map(f => <div className="f" key={f.id}><i>{ext(f.name)}</i><span>{f.name}<small>{size(f.size)}</small></span>
    <button className="line" disabled={busy === f.id} onClick={() => get(f)} aria-label={f.name + ' 받기'}>{busy === f.id ? '받는 중…' : '받기'}</button></div>)}</div>;
}
const ext = n => (String(n).includes('.') ? n.split('.').pop() : '파일').slice(0, 5).toUpperCase();
export const Given = ({ h, onErr }) => h.files.length > 0 && <div className="g"><h3>과제 파일</h3><FileRows files={h.files} onErr={onErr} /></div>;
export const BookBox = ({ id, label, open }) => { const w = wbOf(id); return <div className="f"><span><b>{w[1]}</b><small>{w[2]}</small></span><button className="line" onClick={open}>{label}</button></div>; };

// 제출한 내용
export function Answer({ h, openBook, onErr }) {
  const a = h.answer || {}, fs = a.files || [];
  return <>
    <div className="g"><h3>제출한 내용 <span className="gray" style={{ fontWeight: 500 }}>{when(h.sent_at)}</span></h3>
      {h.how === 'check' && <p className="ans">✓ 완료했다고 체크했어요.</p>}
      {h.how === 'book' && <BookBox id={h.book} label="작성한 워크북 보기" open={openBook} />}
      {a.text && <p className="ans">{a.text}</p>}
      {a.link && <p className="ans">{/^https?:\/\//i.test(a.link) ? <a href={a.link} target="_blank" rel="noopener noreferrer">{a.link}</a> : a.link}</p>}
      {fs.filter(isPic).map(f => <Pic key={f.id} f={f} onErr={onErr} />)}
      {fs.some(f => !isPic(f)) && <FileRows files={fs.filter(f => !isPic(f))} onErr={onErr} />}
    </div>
    {a.memo && <div className="g"><h3>질문 &amp; MEMO</h3><p className="ans">{a.memo}</p></div>}
  </>;
}

// 파일 고르기: 고른 파일은 보내기를 누를 때 올라감. 값은 File 또는 이미 올린 파일({id,name,size,type})
export function Pick({ value, set, label, onMsg, off, id }) {
  const [on, setOn] = useState(false);
  const add = list => {
    const out = [...value]; let m = '';
    for (const f of list) {
      if (out.length >= MAXF) { m = '파일은 ' + MAXF + '개까지 올릴 수 있어요.'; break; }
      if (!f.size) { m = f.name + ' 파일은 내용이 없어요.'; continue; }
      if (f.size > MAXB && !isPic(f)) { m = f.name + ' 파일은 20MB가 넘어서 올릴 수 없어요.'; continue; }
      out.push(f);
    }
    onMsg(m); set(out);
  };
  const drop = e => { e.preventDefault(); setOn(false); add([...e.dataTransfer.files]); };
  if (off) return <div className="drop off"><span>지금은 파일을 올릴 수 없어요<small>파일 저장소를 연결한 뒤에 쓸 수 있어요</small></span></div>;
  return <>
    <label className={'drop' + (on ? ' on' : '')} onDragOver={e => { e.preventDefault(); setOn(true); }} onDragLeave={() => setOn(false)} onDrop={drop}>
      <input id={id} className="vh" type="file" multiple accept="image/*,audio/*,.pdf,.hwp,.hwpx,.doc,.docx,.ppt,.pptx,.xls,.xlsx" onChange={e => { add([...e.target.files]); e.target.value = ''; }} />
      <span>{label}<small>사진, PDF, 한글 파일, 녹음 · 한 개 20MB까지, {MAXF}개까지</small></span>
    </label>
    {value.length > 0 && <div className="files">{value.map((f, i) => <div className="f" key={i}>{f instanceof File && isPic(f) ? <Thumb f={f} /> : <i>{ext(f.name)}</i>}<span>{f.name}<small>{size(f.size)}</small></span>
      <button className="txt" onClick={() => set(value.filter((_, j) => j !== i))} aria-label={f.name + ' 빼기'}>빼기</button></div>)}</div>}
  </>;
}
function Thumb({ f }) { const [u, setU] = useState(''); useEffect(() => { const x = URL.createObjectURL(f); setU(x); return () => URL.revokeObjectURL(x); }, [f]); return u ? <img src={u} alt="" /> : <i />; }

// 사진은 긴 쪽 1800px JPG 로 줄여서 올림 (줄여도 안 작아지면 원래 파일)
async function shrink(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 400 * 1024) return f;
  try {
    const im = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); im.close();
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    return b && b.size < f.size ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f;
  } catch (_) { return f; }
}
// 차례로 올리고 파일 번호를 돌려줌. 중간에 실패하면 올린 것은 done 에 남겨 다시 누를 때 이어서 올림
const done = new WeakMap();
export async function uploadAll(files, onStep) {
  const ids = []; let i = 0;
  for (const f of files) {
    i++;
    if (f.id) { ids.push(f.id); continue; }
    if (!done.has(f)) {
      const small = await shrink(f); if (small.size > MAXB) throw new Error(f.name + ' 파일은 20MB가 넘어서 올릴 수 없어요.');
      const say = p => onStep('파일 올리는 중 ' + i + '/' + files.length + ' · ' + Math.round(p * 100) + '%'); say(0);
      done.set(f, await api.homeworkUpload(small, say));
    }
    ids.push(done.get(f));
  }
  return ids;
}

// 과제로 줄 워크북 고르기 창
export function BookPicker({ value, pick, close }) {
  const ref = useRef(null), [g, setG] = useState(() => Math.max(0, WB.findIndex(x => x[1].some(a => a[0] === value)))), [q, setQ] = useState('');
  useEffect(() => { ref.current.showModal(); }, []);
  const s = q.replace(/\s/g, ''), list = s ? WB.flatMap(x => x[1].filter(a => (a[1] + a[2]).replace(/\s/g, '').includes(s))) : WB[g][1];
  return <dialog ref={ref} className="hwd" aria-label="과제로 줄 워크북 고르기" onClose={close} onClick={e => e.target === ref.current && ref.current.close()}>
    <div className="bh"><h2>과제로 줄 워크북 고르기</h2><button className="txt" onClick={() => ref.current.close()}>닫기</button></div>
    <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="활동 이름으로 찾기" aria-label="활동 이름으로 찾기" />
    <div className="bb"><div className="bg">{WB.map((x, i) => <button key={x[0]} aria-pressed={!s && i === g} onClick={() => { setG(i); setQ(''); }}>{x[0]}</button>)}</div>
      <div className="bl" key={s || g} tabIndex={-1}>{list.map(a => <button key={a[0]} className="row" aria-pressed={a[0] === value} onClick={() => { pick(a); ref.current.close(); }}><b>{a[1]}</b><span className="gray">{a[2]}</span></button>)}
        {!list.length && <p className="empty">찾는 활동이 없어요.</p>}</div></div>
  </dialog>;
}
