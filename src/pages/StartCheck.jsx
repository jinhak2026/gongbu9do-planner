import { Fragment, useRef, useState } from 'react';
import { css } from '../css.js';
import { api } from '../backend.js';
import { SC_QUESTIONS, SC_AREAS, SC_GRADES, SC_LEVELS, SC_CUT, scAnswered, scScores, scType, scCurriculum, scGuessGrade } from '../startcheck.js';

const SECS = ['A', 'B', 'C', 'D'];
const MONTHS = [6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5];
const TRACK_COLOR = { '커리어': ['#FDECEF', '#B42335'], '해빗': ['#EAF1FB', '#1D4ED8'], '스터디': ['#ECF6F0', '#17804F'], '스터디+': ['#F3EEFB', '#6B3FB8'] };
const TYPE_NOTE = {
  '큰다이아몬드형': '네 영역 모두 기준(60점) 이상이에요.',
  '작은다이아몬드형': '세 영역 이상이 기준(60점)보다 낮아요.',
  '자기만족도 부족유형': '자기만족도 영역이 가장 보완이 필요해요.',
  '자기통제력 부족유형': '자기통제력 영역이 가장 보완이 필요해요.',
  '학습환경 부족유형': '학습환경 영역이 가장 보완이 필요해요.',
  '진로이해 부족유형': '진로이해 영역이 가장 보완이 필요해요.',
};

const page = css(`font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; background: #F5F6F8; min-height: 100vh; box-sizing: border-box; padding: 20px 16px 60px`);
const wrap = css(`max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px`);
const box = css(`background: #fff; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 20px 18px`);
const pill = css(`border: 1px solid #1F2328; background: #fff; border-radius: 999px; padding: 7px 14px; font-size: 13px; font-weight: 800; min-height: 36px; font-family: inherit; cursor: pointer; color: #1F2328; text-decoration: none; display: inline-flex; align-items: center`);
const primary = css(`border: 0; background: #1F2328; color: #fff; border-radius: 10px; min-height: 48px; padding: 0 22px; font-size: 15px; font-weight: 800; font-family: inherit; cursor: pointer`);
const ghost = css(`border: 1px solid #B7BDC5; background: #fff; color: #1F2328; border-radius: 10px; min-height: 48px; padding: 0 18px; font-size: 15px; font-weight: 800; font-family: inherit; cursor: pointer`);
const sel = css(`font-family: inherit; border: 1px solid #D5D8DD; border-radius: 10px; padding: 9px 10px; font-size: 14px; font-weight: 700; background: #fff; min-height: 42px`);

export default function StartCheck({ me, student, studentId, initial }) {
  const isCoach = me.role === 'coach' || me.role === 'admin';
  const [sc, setSc] = useState(() => { const s = (initial && initial.startCheck) || {}; return { answers: Array(80).fill(0), ...s, answers: [...(s.answers || []), ...Array(80).fill(0)].slice(0, 80) }; });
  const [hist, setHist] = useState(() => (initial && initial.startCheckHistory) || []);
  const [sec, setSec] = useState(() => { const i = sc.answers.findIndex(x => !x); return i < 0 ? 0 : Math.floor(i / 20); });
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState('');
  const timer = useRef(null);
  const latest = useRef(sc);

  const save = (next, now) => {
    latest.current = next; setSc(next);
    clearTimeout(timer.current);
    const run = () => api.patchPlanner(studentId, { startCheck: latest.current }).catch(e => setMsg('저장하지 못했어요: ' + e.message));
    if (now) return run(); timer.current = setTimeout(run, 500);
  };

  const done = !!sc.doneAt;
  const retake = async () => {
    if (!confirm) { setConfirm(true); return; }
    const h = [...hist, { doneAt: sc.doneAt, scores: sc.scores || scScores(sc.answers), type: sc.type || scType(scScores(sc.answers)) }];
    const next = { answers: Array(80).fill(0), grade: sc.grade || '', level: sc.level || '' };
    try { await api.patchPlanner(studentId, { startCheck: next, startCheckHistory: h }); setHist(h); latest.current = next; setSc(next); setSec(0); setConfirm(false); window.scrollTo(0, 0); }
    catch (e) { setMsg('저장하지 못했어요: ' + e.message); }
  };
  const answered = scAnswered(sc.answers);
  const back = isCoach ? <a href="#/coach" style={pill}>← 회원 목록</a> : <a href="#/" style={pill}>← 플래너로</a>;

  const header = (
    <div style={css(`display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px`)}>
      <div style={css(`display: flex; align-items: center; gap: 12px; flex-wrap: wrap`)}>
        <img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 40px; width: auto; display: block`)} />
        {back}
        {isCoach && <a href={'#/planner/' + studentId} style={pill}>플래너</a>}
      </div>
      <div style={css(`font-size: 14px; font-weight: 800; color: #59616B`)}>{student.name}{isCoach ? ' 회원' : ' 님'}</div>
    </div>);

  // ───────── 결과 ─────────
  if (done) {
    const scores = sc.scores || scScores(sc.answers);
    const type = sc.type || scType(scores);
    const grade = sc.grade || scGuessGrade(student.school) || '';
    const level = sc.level || '';
    const cur = grade && level ? scCurriculum(grade, level, type) : [];
    const d = new Date(sc.doneAt);
    const setMeta = patch => save({ ...sc, ...patch }, true);
    return (
      <div style={page}><div style={wrap}>
        {header}
        <section style={box}>
          <div style={css(`display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap`)}>
            <h1 style={css(`margin: 0; font-size: 20px; font-weight: 900`)}>스타트 체크 결과</h1>
            <span style={css(`font-size: 12px; font-weight: 700; color: #59616B`)}>{d.getFullYear()}.{d.getMonth() + 1}.{d.getDate()} 검사</span>
          </div>
          <div style={css(`margin-top: 16px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap`)}>
            <span style={css(`font-size: 26px; font-weight: 900; color: #D6304A`)}>{type}</span>
            <span style={css(`font-size: 14px; font-weight: 700; color: #59616B`)}>{TYPE_NOTE[type]}</span>
          </div>
          <div style={css(`margin-top: 20px; display: flex; flex-direction: column; gap: 12px`)}>
            {SC_AREAS.map((a, i) => {
              const v = scores[i]; const low = v < SC_CUT;
              return (
                <div key={a} style={css(`display: grid; grid-template-columns: 92px 1fr 52px; align-items: center; gap: 10px`)}>
                  <span style={css(`font-size: 14px; font-weight: 800`)}>{a}</span>
                  <div style={css(`position: relative; height: 14px; background: #F1F2F4; border-radius: 999px`)}>
                    <div style={css(`height: 100%; width: ${v}%; background: ${low ? '#D6304A' : '#1F2328'}; border-radius: 999px`)}></div>
                    <div title="기준 60점" style={css(`position: absolute; top: -4px; bottom: -4px; left: ${SC_CUT}%; border-left: 2px dashed #8A929C`)}></div>
                  </div>
                  <span style={css(`font-size: 15px; font-weight: 900; text-align: right; color: ${low ? '#D6304A' : '#1F2328'}`)}>{v}<span style={css(`font-size: 0.72em; font-weight: 800`)}>점</span></span>
                </div>);
            })}
          </div>
          <p style={css(`margin: 14px 0 0; font-size: 12px; color: #59616B; line-height: 1.6`)}>영역마다 20문항 × 5점, 100점 만점이에요. 점선은 기준 60점이에요.</p>
        </section>

        <section style={box}>
          <h2 style={css(`margin: 0; font-size: 17px; font-weight: 900`)}>추천 커리큘럼 12단계</h2>
          {isCoach ? (
            <div style={css(`display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; align-items: center`)}>
              <label htmlFor="scg" style={css(`position: absolute; left: -9999px`)}>학년</label>
              <select id="scg" style={sel} value={grade} onChange={e => setMeta({ grade: e.target.value })}>
                <option value="">학년 선택</option>{SC_GRADES.map(g => <option key={g}>{g}</option>)}
              </select>
              <label htmlFor="scl" style={css(`position: absolute; left: -9999px`)}>성적대</label>
              <select id="scl" style={sel} value={level} onChange={e => setMeta({ level: e.target.value })}>
                <option value="">성적대 선택</option>{SC_LEVELS.map(g => <option key={g}>{g}</option>)}
              </select>
              <span style={css(`font-size: 12px; font-weight: 700; color: #59616B`)}>{type}</span>
            </div>
          ) : (grade && level ? <div style={css(`margin-top: 8px; font-size: 13px; font-weight: 700; color: #59616B`)}>{grade} · {level} · {type}</div> : null)}
          {cur.length ? (
            <div style={css(`margin-top: 14px; display: flex; flex-direction: column`)}>
              {cur.map(c => { const [bg, fg] = TRACK_COLOR[c.track]; return (
                <div key={c.n} style={css(`display: grid; grid-template-columns: 64px 70px 1fr; gap: 10px; align-items: center; padding: 11px 2px; border-top: 1px solid #F1F2F4`)}>
                  <span style={css(`font-size: 13px; font-weight: 900`)}>{c.n}단계<span style={css(`display: block; font-size: 11px; font-weight: 700; color: #8A929C`)}>{MONTHS[c.n - 1]}월</span></span>
                  <span style={css(`justify-self: start; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: ${bg}; color: ${fg}; white-space: nowrap`)}>{c.track}</span>
                  <span><b style={css(`font-size: 14px`)}>{c.name}</b>{c.detail && c.detail !== c.name && <span style={css(`display: block; font-size: 12px; color: #59616B; margin-top: 2px`)}>{c.detail}</span>}</span>
                </div>); })}
            </div>
          ) : (
            <p style={css(`margin: 12px 0 0; font-size: 13px; color: #59616B; line-height: 1.6`)}>
              {isCoach ? '학년과 성적대를 고르면 유형에 맞는 12단계 커리큘럼이 나와요.' : '담당 선생님이 학년과 성적대를 정하면 추천 커리큘럼이 여기에 나타나요.'}
            </p>
          )}
        </section>

        {hist.length > 0 && (
          <section style={box}>
            <h2 style={css(`margin: 0; font-size: 15px; font-weight: 900`)}>이전 검사</h2>
            {hist.slice().reverse().map((h, i) => { const hd = new Date(h.doneAt); return (
              <div key={i} style={css(`display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 13px; padding: 9px 0; border-top: ${i ? '1px solid #F1F2F4' : '0'}; margin-top: ${i ? 0 : 8}px`)}>
                <span style={css(`font-weight: 800`)}>{hd.getFullYear()}.{hd.getMonth() + 1}.{hd.getDate()} · {h.type}</span>
                <span style={css(`color: #59616B; font-weight: 700`)}>{SC_AREAS.map((a, j) => a + ' ' + h.scores[j]).join(' · ')}</span>
              </div>); })}
          </section>)}

        <div style={css(`display: flex; justify-content: flex-end; align-items: center; gap: 10px`)}>
          <span style={css(`font-size: 13px; font-weight: 700; color: #D6304A`)}>{msg}</span>
          <button style={ghost} onClick={retake}>{confirm ? '한 번 더 눌러 다시 시작' : '다시 검사하기'}</button>
        </div>
      </div></div>);
  }

  // ───────── 검사 ─────────
  const pick = (i, v) => save({ ...sc, answers: sc.answers.map((x, j) => j === i ? v : x) });
  const finish = async () => {
    const first = sc.answers.findIndex(x => !x);
    if (first >= 0) { setSec(Math.floor(first / 20)); setMsg('체크 안 된 문항이 ' + (80 - answered) + '개 있어요. 빨간 문항을 확인해 주세요.'); setTimeout(() => document.getElementById('q' + first)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50); return; }
    const scores = scScores(sc.answers);
    const next = { ...sc, scores, type: scType(scores), doneAt: new Date().toISOString(), by: me.id };
    clearTimeout(timer.current); latest.current = next;
    try { await api.patchPlanner(studentId, { startCheck: next }); setSc(next); setMsg(''); window.scrollTo(0, 0); }
    catch (e) { setMsg('저장하지 못했어요: ' + e.message); }
  };
  const go = n => { setSec(n); setMsg(''); window.scrollTo(0, 0); };
  const showMissing = msg && msg.startsWith('체크 안 된');

  return (
    <div style={page}><div style={wrap}>
      {header}
      <section style={box}>
        <h1 style={css(`margin: 0; font-size: 20px; font-weight: 900`)}>스타트 체크</h1>
        <p style={css(`margin: 8px 0 0; font-size: 14px; color: #59616B; line-height: 1.7`)}>정답이 없는 진단이에요. 문항마다 지금의 나와 가까운 정도를 편안하고 솔직하게 하나씩 골라 주세요. 고른 답은 바로 저장돼서 중간에 나가도 이어서 할 수 있어요.</p>
        <div style={css(`margin-top: 16px; display: flex; align-items: center; gap: 10px`)}>
          <div style={css(`flex: 1; height: 8px; background: #F1F2F4; border-radius: 999px`)}><div style={css(`height: 100%; width: ${answered / 0.8}%; background: #D6304A; border-radius: 999px; transition: width .2s`)}></div></div>
          <span style={css(`font-size: 13px; font-weight: 900`)}>{answered} / 80</span>
        </div>
        <div style={css(`display: flex; gap: 6px; margin-top: 14px`)}>
          {SECS.map((s, i) => { const left = sc.answers.slice(i * 20, i * 20 + 20).filter(x => !x).length; const on = i === sec; return (
            <button key={s} onClick={() => go(i)} aria-pressed={on} style={css(`flex: 1; border: 1.5px solid ${on ? '#1F2328' : '#D5D8DD'}; background: ${on ? '#1F2328' : '#fff'}; color: ${on ? '#fff' : '#1F2328'}; border-radius: 10px; min-height: 48px; font-family: inherit; font-size: 14px; font-weight: 900; cursor: pointer`)}>
              진단 {s}<span style={css(`display: block; font-size: 11px; font-weight: 700; opacity: .75`)}>{left ? left + '개 남음' : '완료 ✓'}</span>
            </button>); })}
        </div>
      </section>

      <section style={box}>
        <div style={css(`display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap`)}>
          <h2 style={css(`margin: 0; font-size: 17px; font-weight: 900`)}>진단 {SECS[sec]}</h2>
          <span style={css(`font-size: 12px; font-weight: 700; color: #59616B`)}>1 전혀 아니다 · 3 보통 · 5 매우 그렇다</span>
        </div>
        <div style={css(`margin-top: 8px; display: flex; flex-direction: column`)}>
          {SC_QUESTIONS[sec].map((q, k) => { const i = sec * 20 + k; const v = sc.answers[i]; const miss = showMissing && !v; return (
            <div key={i} id={'q' + i} style={css(`display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; padding: 14px 2px; border-top: 1px solid #F1F2F4; ${miss ? 'background: #FDF2F4;' : ''}`)}>
              <div style={css(`flex: 1 1 300px; font-size: 15px; font-weight: 700; line-height: 1.5; display: flex; gap: 8px`)}>
                <span style={css(`flex: 0 0 22px; color: ${miss ? '#D6304A' : '#8A929C'}; font-weight: 900`)}>{k + 1}</span><span>{q}</span>
              </div>
              <div role="radiogroup" aria-label={(k + 1) + '번 문항'} style={css(`display: flex; gap: 6px; flex: 0 0 auto`)}>
                {[1, 2, 3, 4, 5].map(n => { const on = v === n; return (
                  <button key={n} role="radio" aria-checked={on} onClick={() => pick(i, n)} style={css(`width: 44px; height: 44px; border-radius: 999px; border: 1.5px solid ${on ? '#D6304A' : '#D5D8DD'}; background: ${on ? '#D6304A' : '#fff'}; color: ${on ? '#fff' : '#1F2328'}; font-family: inherit; font-size: 15px; font-weight: 900; cursor: pointer`)}>{n}</button>); })}
              </div>
            </div>); })}
        </div>
      </section>

      <div style={css(`display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap`)}>
        <div>{sec > 0 && <button style={ghost} onClick={() => go(sec - 1)}>← 진단 {SECS[sec - 1]}</button>}</div>
        <span role="alert" style={css(`flex: 1 1 200px; text-align: center; font-size: 13px; font-weight: 800; color: #D6304A`)}>{msg}</span>
        {sec < 3
          ? <button style={primary} onClick={() => go(sec + 1)}>진단 {SECS[sec + 1]} →</button>
          : <button style={primary} onClick={finish}>결과 보기</button>}
      </div>
    </div></div>);
}
