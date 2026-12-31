import { useEffect, useRef, useState } from 'react';
import { css } from './css.js';
import { api } from './backend.js';

const PAGE_NAME = h => {
  const p = h.replace(/^#\/?/, '').split('/')[0];
  return { '': '플래너', planner: '플래너', coach: '코치 화면', homework: '코치 과제 화면', report: '학부모 리포트', startcheck: '스타트 체크', me: '내 정보' }[p] || p;
};

// 화면 오른쪽 아래 고정 버튼 → 의견 보내기, 내 의견에서 관리자 답변 보기
const pad = n => String(n).padStart(2, '0');
const when = iso => { if (!iso) return ''; const d = new Date(iso); return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };

export default function Feedback() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [state, setState] = useState(''); // '', 'sending', 'sent', 'error:...'
  const ta = useRef(null);
  const [view, setView] = useState('write'); // 'write' | 'mine'
  const [mine, setMine] = useState(null);
  const unseen = (mine || []).filter(f => f.reply && !f.reply_seen).length;
  const loadMine = async () => { try { setMine(await api.myFeedback()); } catch (e) { setMine(m => m || []); } };
  useEffect(() => { loadMine(); const iv = setInterval(loadMine, 5 * 60e3); return () => clearInterval(iv); }, []);
  const openMine = async () => { setView('mine'); await loadMine(); try { await api.myFeedbackSeen(); } catch (e) {} };
  useEffect(() => { if (open && view === 'mine' && unseen) api.myFeedbackSeen().catch(() => {}); }, [open, view, unseen]);
  useEffect(() => { if (open && state !== 'sent') setTimeout(() => ta.current && ta.current.focus(), 30); }, [open, state]);
  useEffect(() => {
    if (!open) return;
    const k = e => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open]);

  const send = async () => {
    if (!msg.trim() || state === 'sending') return;
    setState('sending');
    try {
      await api.sendFeedback(msg, PAGE_NAME(location.hash || '#/') + ' · ' + (location.hash || '#/'), (window.innerWidth < 760 ? '모바일' : 'PC') + ' · ' + navigator.userAgent);
      setMsg(''); setState('sent'); loadMine();
    } catch (e) { setState('error:' + (e.message || '보내지 못했어요')); }
  };

  return (<>
    <div aria-hidden="true" style={css(`height: 76px`)} />
    {open && (
      <div role="dialog" aria-label="의견 보내기" style={css(`position: fixed; right: 20px; bottom: 88px; z-index: 60; width: min(360px, calc(100vw - 32px)); background: #fff; border-radius: 16px; box-shadow: 0 16px 40px rgba(31,35,40,0.22); font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; overflow: hidden`)}>
        <div style={css(`background: #1F2328; color: #fff; padding: 16px 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px`)}>
          <div>
            <div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1px; color: #F5B26B`)}>BETA</div>
            <div style={css(`font-size: 17px; font-weight: 900; margin-top: 2px`)}>의견 보내기</div>
          </div>
          <button aria-label="닫기" onClick={() => setOpen(false)} style={css(`border: 0; background: transparent; color: #fff; font-size: 22px; line-height: 1; width: 32px; height: 32px; cursor: pointer; padding: 0`)}>×</button>
        </div>
        <div role="tablist" style={css(`display: flex; border-bottom: 1px solid #E3E6EA`)}>
          {[['write', '의견 쓰기'], ['mine', '내 의견']].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={view === k} onClick={() => k === 'mine' ? openMine() : setView('write')}
              style={css(`flex: 1; border: 0; border-bottom: 2px solid ${view === k ? '#1F2328' : 'transparent'}; background: #fff; padding: 10px 0; font-family: inherit; font-size: 13px; font-weight: 900; color: ${view === k ? '#1F2328' : '#8A929C'}; cursor: pointer`)}>
              {l}{k === 'mine' && unseen > 0 && <span style={css(`margin-left: 6px; background: #D6304A; color: #fff; border-radius: 999px; padding: 1px 7px; font-size: 11px`)}>{unseen}</span>}
            </button>))}
        </div>
        {view === 'mine' ? (
          <div style={css(`max-height: min(420px, calc(100vh - 260px)); overflow-y: auto; padding: 4px 18px 14px`)}>
            {!mine ? <div style={css(`padding: 30px 0; text-align: center; font-size: 13px; color: #59616B; font-weight: 700`)}>불러오는 중…</div>
            : !mine.length ? <div style={css(`padding: 30px 0; text-align: center; font-size: 13px; color: #59616B; font-weight: 700`)}>아직 보낸 의견이 없어요</div>
            : mine.map(f => (
              <div key={f.id} style={css(`padding: 12px 0; border-bottom: 1px solid #E3E6EA`)}>
                <div style={css(`font-size: 11px; font-weight: 800; color: #8A929C`)}>{when(f.created_at)} 보냄</div>
                <div style={css(`margin-top: 4px; font-size: 13px; line-height: 1.6; white-space: pre-wrap; word-break: break-word`)}>{f.message}</div>
                {f.reply ? (
                  <div style={css(`margin-top: 8px; background: #F5F6F8; border-radius: 10px; padding: 10px 12px`)}>
                    <div style={css(`display: flex; justify-content: space-between; gap: 8px; font-size: 11px; font-weight: 900`)}>
                      <span>관리자 답변{f.reply_seen ? '' : <span style={css(`margin-left: 6px; color: #D6304A`)}>NEW</span>}</span>
                      <span style={css(`color: #8A929C; font-weight: 800`)}>{when(f.replied_at)}</span>
                    </div>
                    <div style={css(`margin-top: 4px; font-size: 13px; line-height: 1.6; white-space: pre-wrap; word-break: break-word`)}>{f.reply}</div>
                  </div>
                ) : <div style={css(`margin-top: 6px; font-size: 12px; font-weight: 700; color: #8A929C`)}>아직 답변 전이에요</div>}
              </div>))}
          </div>
        ) : state === 'sent' ? (
          <div style={css(`padding: 28px 20px 22px; text-align: center`)}>
            <div style={css(`font-size: 30px`)}>✓</div>
            <div style={css(`font-size: 16px; font-weight: 900; margin-top: 6px`)}>의견이 잘 전달됐어요</div>
            <p style={css(`margin: 8px 0 0; font-size: 13px; color: #59616B; line-height: 1.6`)}>보내 주신 의견은 플래너를 고치는 데 참고할게요. 답변이 달리면 위쪽 <b>내 의견</b>에서 볼 수 있어요.</p>
            <div style={css(`display: flex; gap: 8px; justify-content: center; margin-top: 18px`)}>
              <button onClick={() => setState('')} style={css(`border: 1px solid #B7BDC5; background: #fff; border-radius: 10px; padding: 0 14px; min-height: 40px; font-family: inherit; font-size: 13px; font-weight: 800; cursor: pointer`)}>하나 더 보내기</button>
              <button onClick={() => { setOpen(false); setState(''); }} style={css(`border: 0; background: #1F2328; color: #fff; border-radius: 10px; padding: 0 18px; min-height: 40px; font-family: inherit; font-size: 13px; font-weight: 800; cursor: pointer`)}>닫기</button>
            </div>
          </div>
        ) : (
          <div style={css(`padding: 16px 18px 18px`)}>
            <p style={css(`margin: 0; font-size: 13px; color: #59616B; line-height: 1.6`)}>불편한 점, 바라는 기능, 오류를 자유롭게 적어 주세요. 지금 보고 있는 화면도 함께 전달돼요.</p>
            <label htmlFor="fbmsg" style={css(`position: absolute; left: -9999px`)}>의견</label>
            <textarea id="fbmsg" ref={ta} value={msg} maxLength={3000} onChange={e => { setMsg(e.target.value); if (state.startsWith('error')) setState(''); }}
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); }}
              placeholder="예: 주간 플래너에서 할 일을 옮길 때 잘 안 잡혀요"
              style={css(`display: block; width: 100%; box-sizing: border-box; margin-top: 12px; min-height: 130px; resize: vertical; border: 1px solid #D5D8DD; border-radius: 10px; padding: 12px; font-family: inherit; font-size: 14px; line-height: 1.6; color: #1F2328`)} />
            <div style={css(`display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 12px`)}>
              <span style={css(`font-size: 11px; font-weight: 700; color: ${state.startsWith('error') ? '#D6304A' : '#8A929C'}; line-height: 1.5`)}>{state.startsWith('error') ? state.slice(6) : ''}</span>
              <button onClick={send} disabled={!msg.trim() || state === 'sending'} style={css(`flex: 0 0 auto; border: 0; background: ${msg.trim() ? '#D6304A' : '#E3E6EA'}; color: ${msg.trim() ? '#fff' : '#8A929C'}; border-radius: 10px; padding: 0 18px; min-height: 42px; font-family: inherit; font-size: 14px; font-weight: 900; cursor: ${msg.trim() ? 'pointer' : 'default'}`)}>{state === 'sending' ? '보내는 중…' : '보내기'}</button>
            </div>
          </div>
        )}
      </div>
    )}
    <button aria-label="의견 보내기" aria-expanded={open} onClick={() => { const o = !open; setOpen(o); if (state === 'sent') setState(''); if (o && unseen) openMine(); }} title="의견 보내기"
      style={css(`position: fixed; right: 20px; bottom: 20px; z-index: 60; height: 52px; border: 0; border-radius: 999px; background: ${open ? '#1F2328' : '#D6304A'}; color: #fff; box-shadow: 0 8px 22px rgba(31,35,40,0.25); display: flex; align-items: center; gap: 8px; padding: 0 18px 0 16px; font-family: 'SUIT', system-ui, sans-serif; font-size: 14px; font-weight: 900; cursor: pointer`)}>
      {open
        ? <span style={css(`font-size: 22px; line-height: 1; width: 22px; text-align: center`)}>×</span>
        : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" strokeWidth="3" /></svg>}
      <span>의견</span>
      {!open && unseen > 0 && <span aria-label={'새 답변 ' + unseen + '개'} style={css(`position: absolute; top: -4px; right: -4px; min-width: 20px; height: 20px; border-radius: 999px; background: #fff; color: #D6304A; border: 2px solid #D6304A; font-size: 11px; font-weight: 900; display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: 0 4px`)}>{unseen}</span>}
    </button>
  </>);
}
