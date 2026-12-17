import { Fragment } from 'react';
import { css } from '../css.js';
import { U } from '../units.jsx';

export default function ReportView(v) {
  return (<>
<div style={css(`font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; background: #F5F6F8; min-height: 900px; box-sizing: border-box; padding: 24px`)}>
<div style={css(`max-width: 1100px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px`)}>
<header style={css(`display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px`)}>
<div style={css(`font-weight: 900; font-size: 20px`)}>학부모 리포트 · {v.name}</div>
<a href="#/coach" style={css(`font-size: 13px; font-weight: 800; text-decoration: none; border: 1px solid #1F2328; border-radius: 999px; padding: 6px 14px`)}>← 코치 화면</a>
</header>
<div style={css(`display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start`)}>

<section style={css(`flex: 1 1 380px; min-width: 0`)}>
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-bottom: 8px`)}>캡처 미리보기 (이미지로 저장됩니다)</div>
<div ref={v.cardRef} style={css(`background: #fff; border: 1px solid #E3E6EA; border-radius: 18px; padding: 22px; box-shadow: 0 6px 24px rgba(27,27,31,0.06); font-family: 'SUIT', system-ui, sans-serif`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: center`)}><div style={css(`display: flex; align-items: center; gap: 10px`)}><img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 34px; width: auto; display: block`)} /><span style={css(`font-weight: 900; font-size: 16px`)}>주간 리포트</span></div><div style={css(`font-size: 12px; color: #59616B`)}>{v.range}</div></div>
<div style={css(`font-size: 14px; margin-top: 4px`)}>{v.who}</div>
<div style={css(`display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 16px`)}>
{(v.tiles || []).map((t, _i0) => (<Fragment key={_i0}>
<div style={css(`background: #F5F6F8; border-radius: 10px; padding: 12px`)}><div style={css(`font-size: 11px; color: #59616B; font-weight: 800`)}>{t.l}</div><div style={css(`font-size: 20px; font-weight: 900; color: ${t.c}`)}><U t={t.v} w={900} /></div></div>
</Fragment>))}
</div>
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-top: 16px`)}>요일별 공부 시간</div>
<div style={css(`display: flex; align-items: flex-end; gap: 8px; height: 90px; margin-top: 8px`)}>
{(v.week || []).map((w, _i0) => (<Fragment key={_i0}>
<div style={css(`flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; justify-content: flex-end; height: 100%`)}><div style={css(`width: 100%; height: ${w.px}px; background: #1F2328; border-radius: 4px 4px 0 0`)}></div><div style={css(`font-size: 11px; color: #59616B`)}>{w.d}</div></div>
</Fragment>))}
</div>
{(v.showPlan) && (<>
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-top: 16px`)}>다음 주 계획</div>
<div style={css(`font-size: 13px; line-height: 1.7; margin-top: 6px`)}>{(v.plan || []).map((p, _i1) => (<Fragment key={_i1}><div>{p}</div></Fragment>))}</div>
</>)}
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-top: 16px`)}>코치 한마디</div>
<p style={css(`margin: 6px 0 0; font-size: 14px; line-height: 1.6; white-space: pre-line`)}>{v.msgShort}</p>
</div>
</section>

<section style={css(`flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 12px`)}>
<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 18px 2px`)}>
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-bottom: 8px`)}>리포트에 넣을 항목</div>
<div style={css(`display: flex; flex-wrap: wrap; gap: 6px`)}>
{(v.opts || []).map((o, _i0) => (<Fragment key={_i0}>
<button onClick={o.toggle} style={css(`border: 1px solid ${o.ring}; background: ${o.bg}; color: ${o.fg}; border-radius: 999px; padding: 8px 12px; font-size: 13px; font-weight: 800; min-height: 36px`)}>{o.label}</button>
</Fragment>))}
</div>
</div>
<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 18px 2px`)}>
<label htmlFor="msg" style={css(`display: block; font-size: 12px; font-weight: 800; color: #59616B; margin-bottom: 8px`)}>학부모님께 보낼 메시지</label>
<textarea id="msg" value={v.msg} onChange={v.onMsg} rows="9" style={css(`width: 100%; box-sizing: border-box; border: 1px solid #E3E6EA; border-radius: 10px; padding: 12px; font-size: 14px; line-height: 1.6; resize: vertical`)} />
<div style={css(`display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px`)}>
{(v.chips || []).map((c, _i0) => (<Fragment key={_i0}><button onClick={c.add} style={css(`border: 1px dashed #B7BDC5; background: #fff; border-radius: 8px; padding: 6px 10px; font-size: 12px; min-height: 32px`)}>+ {c.label}</button></Fragment>))}
</div>
</div>
<div style={css(`display: flex; gap: 10px; flex-wrap: wrap`)}>
<button onClick={v.markCopied} style={css(`flex: 1 1 140px; border: 1px solid #1F2328; background: #fff; border-radius: 10px; min-height: 48px; font-weight: 800`)}>{v.copyLabel}</button>
<button onClick={v.saveImage} style={css(`flex: 1 1 140px; border: 1px solid #1F2328; background: #fff; border-radius: 10px; min-height: 48px; font-weight: 800`)}>{v.imgLabel}</button>
<button disabled title="다음 단계에서 연결돼요" style={css(`flex: 1 1 100%; border: 0; background: #F3C2CA; color: #fff; border-radius: 10px; min-height: 52px; font-weight: 800; font-size: 15px; cursor: default`)}>카카오 알림톡으로 보내기 (준비 중)</button>
</div>
</section>
</div>
</div>
</div>
  </>);
}
