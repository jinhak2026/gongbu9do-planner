import { css } from './css.js';

const SUBJ = { kor: '국어', math: '수학', eng: '영어', sci: '과학', soc: '사회', etc: '기타' };
const COLOR = { kor: '#FFD9DE', math: '#D6E8FF', eng: '#D5F3E1', sci: '#E8E0FF', soc: '#FFF1C4', etc: '#FFE4D1' };
const btn = css(`border: 1.5px solid #1F2328; background: #fff; border-radius: 10px; min-height: 44px; padding: 0 18px; font-size: 14px; font-weight: 800; cursor: pointer`);
const primary = css(`border: 0; background: #1F2328; color: #fff; border-radius: 10px; min-height: 44px; padding: 0 20px; font-size: 14px; font-weight: 800; cursor: pointer`);

// Shows what was read from a paper planner photo, lets the student fix it, then applies it.
export default function PhotoReview({ photo, dateLabel, onChange, onApply, onClose }) {
  const box = css(`position: fixed; inset: 0; background: rgba(31,35,40,0.45); display: flex; align-items: flex-start; justify-content: center; padding: 40px 16px; overflow-y: auto; z-index: 50; font-family: 'SUIT', system-ui, sans-serif; color: #1F2328`);
  const card = css(`background: #fff; border-radius: 18px; width: 100%; max-width: 680px; padding: 24px; box-shadow: 0 20px 50px rgba(31,35,40,0.25); display: flex; flex-direction: column; gap: 14px`);
  const head = (
    <div style={css(`display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #1F2328; padding-bottom: 10px`)}>
      <div style={css(`font-size: 20px; font-weight: 900`)}>종이 플래너로 업데이트</div>
      <div style={css(`font-size: 13px; font-weight: 800; color: #59616B`)}>{dateLabel} 에 넣어요</div>
    </div>
  );
  if (photo.status === 'reading') return (
    <div style={box} role="dialog" aria-modal="true" aria-label="사진 읽는 중"><div style={card}>{head}
      {photo.preview && <img src={photo.preview} alt="올린 사진" style={css(`max-height: 260px; object-fit: contain; border-radius: 10px; background: #F5F6F8`)} />}
      <div style={css(`font-size: 15px; font-weight: 800; padding: 12px 0`)}>사진을 읽고 있어요… {photo.sec ? photo.sec + '초' : ''} <span style={css(`font-weight: 700; color: #59616B`)}>(보통 10~30초, 길면 1분쯤 걸려요)</span></div>
    </div></div>
  );
  if (photo.status === 'error') return (
    <div style={box} role="dialog" aria-modal="true" aria-label="사진 읽기 실패"><div style={card}>{head}
      <div role="alert" style={css(`font-size: 15px; font-weight: 800; color: #D6304A`)}>{photo.err}</div>
      <div style={css(`display: flex; justify-content: flex-end`)}><button style={btn} onClick={onClose}>닫기</button></div>
    </div></div>
  );
  const items = photo.items || [];
  const setItem = (i, patch) => onChange({ items: items.map((x, j) => j === i ? { ...x, ...patch } : x) });
  const slots = (photo.blocks || []).reduce((a, b) => a + (b.to_slot - b.from_slot + 1), 0);
  return (
    <div style={box} role="dialog" aria-modal="true" aria-label="읽은 내용 확인"><div style={card}>{head}
      <div style={css(`display: flex; gap: 14px; flex-wrap: wrap; align-items: flex-start`)}>
        {photo.preview && <img src={photo.preview} alt="올린 사진" style={css(`width: 180px; max-height: 240px; object-fit: contain; border-radius: 10px; background: #F5F6F8; flex: 0 0 auto`)} />}
        <div style={css(`flex: 1 1 280px; font-size: 13px; font-weight: 700; color: #59616B; line-height: 1.6`)}>
          읽은 내용을 확인하고, 틀린 글자는 고치고, 넣지 않을 줄은 체크를 빼 주세요.
          {photo.date && <div>사진 속 날짜: <b style={css(`color: #1F2328`)}>{photo.date}</b></div>}
        </div>
      </div>
      <div>
        <div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1.5px; border-bottom: 1.5px solid #1F2328; padding-bottom: 6px`)}>TASKS · {items.filter(x => x.on).length}개 넣기</div>
        {!items.length && <div style={css(`font-size: 14px; color: #59616B; padding: 12px 0`)}>읽은 할 일이 없어요</div>}
        {items.map((it, i) => (
          <div key={i} style={css(`display: flex; align-items: center; gap: 6px; border-bottom: 1px solid #E3E6EA; min-height: 46px; opacity: ${it.on ? 1 : 0.45}`)}>
            <input type="checkbox" aria-label="이 줄 넣기" checked={it.on} onChange={e => setItem(i, { on: e.target.checked })} style={css(`width: 18px; height: 18px; accent-color: #1F2328`)} />
            <select aria-label="과목" value={it.subject} onChange={e => setItem(i, { subject: e.target.value })} style={css(`border: 0; background: ${COLOR[it.subject] || '#fff'}; border-radius: 6px; font-size: 13px; font-weight: 800; padding: 4px`)}>
              {Object.keys(SUBJ).map(k => <option key={k} value={k}>{SUBJ[k]}</option>)}
            </select>
            <input aria-label="할 일" value={it.text} onChange={e => setItem(i, { text: e.target.value })} style={css(`flex: 1; min-width: 0; border: 0; border-bottom: 1px dashed #D5D8DD; font-size: 15px; font-weight: 600; padding: 6px 2px`)} />
            <label style={css(`display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 800; white-space: nowrap`)}>
              <input type="checkbox" checked={it.done} onChange={e => setItem(i, { done: e.target.checked })} style={css(`width: 16px; height: 16px; accent-color: #1F2328`)} />완료
            </label>
          </div>
        ))}
      </div>
      <label style={css(`display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 800`)}>
        <input type="checkbox" checked={!!photo.useCells} onChange={e => onChange({ useCells: e.target.checked })} disabled={!slots && !photo.useCells} style={css(`width: 18px; height: 18px; accent-color: #1F2328`)} />
        타임테이블 칠한 칸도 넣기 <span style={css(`color: #59616B; font-weight: 700`)}>({slots}칸 · {Math.floor(slots * 10 / 60)}시간 {slots * 10 % 60}분)</span>
      </label>
      <div style={css(`display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap`)}>
        <button style={btn} onClick={onClose}>취소</button>
        <button style={primary} onClick={onApply}>플래너에 넣기</button>
      </div>
    </div></div>
  );
}
