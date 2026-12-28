import { Fragment } from 'react';
import { css } from '../css.js';
import { U } from '../units.jsx';

export default function CoachView(v) {
  return (<>
<div style={css(`font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; background: #F5F6F8; min-height: 900px; box-sizing: border-box; padding: 24px`)}>
<div style={css(`max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px`)}>
<header style={css(`display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px`)}>
<div style={css(`display: flex; align-items: baseline; gap: 12px`)}>
<div style={css(`display: flex; align-items: center; gap: 10px`)}><img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 40px; width: auto; display: block`)} /><span style={css(`font-size: 14px; font-weight: 900; color: #1D4ED8`)}>코치</span></div>
<div style={css(`font-size: 14px; color: #59616B`)}>{v.subtitle}</div>
</div>
<div style={css(`display: flex; align-items: center; gap: 10px; flex-wrap: wrap`)}>
<div style={css(`font-size: 13px; font-weight: 800; background: #fff; border-radius: 999px; padding: 8px 14px`)}>코치ID <b style={css(`letter-spacing: 2px; color: #D6304A; margin-left: 4px`)}>{v.inviteCode}</b></div>
<span style={css(`font-size: 13px; font-weight: 800`)}>{v.myName} 코치</span>
<button onClick={v.signOut} style={css(`font-size: 13px; font-weight: 800; border: 0; background: transparent; color: #59616B; padding: 7px 4px; min-height: 36px`)}>로그아웃</button>
</div>
</header>

<div style={css(`display: flex; flex-wrap: wrap; gap: 12px`)}>
<div style={css(`flex: 1 1 180px; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 14px 2px`)}><div style={css(`font-size: 12px; color: #59616B; font-weight: 800`)}>오늘 플래너 작성</div><div style={css(`font-size: 26px; font-weight: 900`)}>{v.kWritten}</div></div>
<div style={css(`flex: 1 1 180px; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 14px 2px`)}><div style={css(`font-size: 12px; color: #59616B; font-weight: 800`)}>평균 달성률 (지난 7일)</div><div style={css(`font-size: 26px; font-weight: 900`)}><U t={v.kRate} w={900} /></div></div>
<div style={css(`flex: 1 1 180px; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 14px 2px`)}><div style={css(`font-size: 12px; color: #B42335; font-weight: 800`)}>살펴볼 회원</div><div style={css(`font-size: 26px; font-weight: 900; color: #B42335`)}>{v.kWatch}</div></div>
<div style={css(`flex: 1 1 180px; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 14px 2px`)}><div style={css(`font-size: 12px; color: #59616B; font-weight: 800`)}>오늘 수업</div><div style={css(`font-size: 26px; font-weight: 900`)}>{v.kClass}</div></div>
</div>

{v.error && (<div role="alert" style={css(`font-size: 13px; font-weight: 800; color: #B42335`)}>{v.error} · 잠시 후 새로고침해 주세요.</div>)}
{(v.empty) && (<>
<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 40px 2px; text-align: center`)}>
<div style={css(`font-size: 18px; font-weight: 900`)}>아직 담당 회원이 없어요</div>
<p style={css(`font-size: 14px; color: #59616B; line-height: 1.7; margin: 10px 0 0`)}>관리자가 올린 공부9도 명단에서 이 코치에게 연결된 회원이 여기에 나타나요.</p>
</div>
</>)}
{(v.hasMembers) && (<>
<div style={css(`display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start`)}>
<section style={css(`flex: 1 1 440px; min-width: 0; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 8px 2px 0`)}>
<div style={css(`position: relative; padding: 6px 0 4px`)}>
<input type="text" value={v.q} onChange={v.onQ} placeholder="회원 이름, 학교, 아이디로 찾기" aria-label="회원 찾기" style={css(`width: 100%; box-sizing: border-box; border: 1px solid #D5D8DD; border-radius: 12px; background: #fff; padding: 10px 104px 10px 14px; font-size: 16px; font-family: inherit; color: #1F2328; min-height: 44px`)} />
{v.found != null && (<div style={css(`position: absolute; right: 6px; top: 6px; height: 44px; display: flex; align-items: center; gap: 4px`)}>
<span role="status" style={css(`font-size: 12px; font-weight: 800; color: #59616B`)}>{v.found}명</span>
<button onClick={v.clearQ} aria-label="검색 지우기" style={css(`border: 0; background: transparent; width: 36px; height: 36px; font-size: 14px; color: #59616B; cursor: pointer`)}>✕</button>
</div>)}
</div>
<div style={css(`overflow-x: auto`)}>
<div style={css(`display: grid; grid-template-columns: 1.4fr 0.8fr 0.9fr 1fr 1fr; gap: 8px; padding: 10px 18px; font-size: 12px; font-weight: 800; color: #59616B; min-width: 460px`)}>
{v.heads.map(h => (<div key={h.k}><button onClick={h.sort} aria-label={h.l + ' 정렬, 지금 ' + h.aria} style={css(`border: 0; background: transparent; padding: 4px 0; font: inherit; text-align: left; color: ${h.on ? '#1F2328' : '#59616B'}; cursor: pointer; display: inline-flex; align-items: center; gap: 3px`)}>{h.l}<span aria-hidden="true" style={css(`font-size: 10px; opacity: ${h.on ? 1 : 0.4}`)}>{h.mark}</span></button></div>))}
</div>
{(v.members || []).map(m => (<Fragment key={m.id}>
<button onClick={m.pick} aria-pressed={m.on} style={css(`display: grid; grid-template-columns: 1.4fr 0.8fr 0.9fr 1fr 1fr; gap: 8px; align-items: center; width: 100%; min-width: 460px; border: 0; border-top: 1px solid #F1F2F4; background: ${m.bg}; text-align: left; padding: 12px 18px; font-size: 14px; min-height: 52px`)}>
<div><b>{m.name}</b><div style={css(`font-size: 12px; color: #59616B`)}>{m.school}</div></div>
<div>{m.streak}일</div>
<div>{m.today}</div>
<div style={css(`display: flex; align-items: center; gap: 6px`)}><div style={css(`flex: 1; height: 6px; background: #F1F2F4; border-radius: 999px`)}><div style={css(`height: 100%; width: ${m.rate}%; background: ${m.barColor}; border-radius: 999px`)}></div></div><span style={css(`font-size: 12px; font-weight: 800`)}>{m.rate}%</span></div>
<div><span style={css(`font-size: 12px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: ${m.tagBg}; color: ${m.tagFg}`)}>{m.status}</span></div>
</button>
</Fragment>))}
{v.found === 0 && (<div style={css(`padding: 22px 18px; font-size: 14px; font-weight: 700; color: #59616B; border-top: 1px solid #F1F2F4`)}>찾는 회원이 없어요. 이름을 다시 확인해 주세요.</div>)}
</div>
</section>

<section style={css(`flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 16px`)}>
<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 18px 2px`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap`)}>
<div><div style={css(`font-size: 20px; font-weight: 900`)}>{v.cur.name}{(v.cur.terminated) && (<span style={css(`margin-left: 8px; font-size: 12px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: #FBE9EA; color: #B42335; vertical-align: middle`)}>해지</span>)}</div><div style={css(`font-size: 13px; color: #59616B`)}>{v.cur.school} · 다음 수업 {v.cur.next}</div></div>
<div style={css(`display: flex; gap: 8px`)}>
<a href={v.cur.workbookHref} style={css(`border: 1.5px solid #1F2328; color: #1F2328; text-decoration: none; border-radius: 10px; padding: 10.5px 14.5px; font-size: 14px; font-weight: 800`)}>워크북 열기</a>
<a href={v.cur.plannerHref} style={css(`background: #1F2328; color: #fff; text-decoration: none; border-radius: 10px; padding: 12px 16px; font-size: 14px; font-weight: 800`)}>플래너 보기</a>
</div>
</div>
<div style={css(`margin-top: 16px; border-top: 1px solid #E3E6EA; padding-top: 12px`)}>
<div style={css(`display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; color: #59616B`)}><img src="./mark.svg" alt="" style={css(`height: 18px; width: auto`)} />수업 요일 <span style={css(`font-weight: 700`)}>· 학생 플래너에 이 요일마다 표시가 생겨요</span></div>
<div style={css(`display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 8px`)}>
{(v.dayChips || []).map((c, _i0) => (<Fragment key={_i0}>
<button onClick={c.toggle} aria-pressed={c.on} style={css(`width: 40px; height: 40px; border-radius: 10px; border: 1.5px solid ${c.ring}; background: ${c.bg}; color: ${c.fg}; font-size: 14px; font-weight: 900`)}>{c.l}</button>
</Fragment>))}
</div>
</div>
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-top: 16px`)}>최근 14일 공부 시간</div>
<div style={css(`display: flex; align-items: flex-end; gap: 4px; height: 70px; margin-top: 8px`)}>
{(v.cur.bars || []).map((b, _i0) => (<Fragment key={_i0}><div style={css(`flex: 1; height: ${b.px}px; background: ${b.bg}; border-radius: 3px 3px 0 0`)}></div></Fragment>))}
</div>
<div style={css(`font-size: 12px; font-weight: 800; color: #59616B; margin-top: 16px`)}>지난 수업 이후 계획 점검 (과목별 완료)</div>
{v.cur.checks.length > 0 && !v.cur.checks[0].r ? (<div style={css(`margin-top: 8px; font-size: 14px; color: ${v.cur.checks[0].color}`)}>{v.cur.checks[0].t}</div>)
: (<div style={css(`display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); margin-top: 8px`)}>
{v.cur.checks.map(c => (<div key={c.t} style={css(`text-align: center; padding: 8px 2px; border-right: 1px solid #E3E6EA`)}>
<div style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>{c.t}</div>
<div style={css(`margin-top: 8px; font-size: 17px; font-weight: 900; font-variant-numeric: tabular-nums; color: ${c.color}`)}>{c.r}</div>
</div>))}
</div>)}
</div>

{v.note && (<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 18px 2px`)}>
<h2 style={css(`margin: 0; font-size: 16px; font-weight: 900`)}>코치 메모</h2>
<p style={css(`margin: 4px 0 0; font-size: 12px; font-weight: 700; color: #59616B`)}>학생에게는 보이지 않아요. 체크하지 않으면 나만 봐요.</p>
<textarea aria-label={v.cur.name + ' 회원 메모'} value={v.note.text} onChange={v.note.onText} maxLength={2000} rows={3} placeholder="상담 내용, 학부모 통화, 다음에 챙길 것" style={css(`width: 100%; box-sizing: border-box; margin-top: 10px; border: 1px solid #D5D8DD; border-radius: 12px; background: #fff; padding: 10px 12px; font: inherit; font-size: 16px; line-height: 1.5; color: #1F2328; resize: vertical`)} />
<div style={css(`display: flex; align-items: center; gap: 10px; margin-top: 6px`)}>
<button onClick={v.note.save} disabled={v.note.busy} style={css(`border: 0; border-radius: 10px; background: #1F2328; color: #fff; padding: 0 18px; min-height: 40px; font-size: 14px; font-weight: 800; font-family: inherit; opacity: ${v.note.busy ? 0.35 : 1}; cursor: ${v.note.busy ? 'default' : 'pointer'}`)}>메모 저장</button>
<label style={css(`display: inline-flex; align-items: center; gap: 7px; min-height: 40px; font-size: 13px; font-weight: 800; color: #1F2328; cursor: pointer`)}><input type="checkbox" checked={v.note.shared} onChange={v.note.onShared} style={css(`width: 17px; height: 17px; margin: 0; accent-color: #1F2328`)} />담당 코치 함께 보기</label>
{v.note.err && <span role="alert" style={css(`font-size: 13px; font-weight: 800; color: #B42335`)}>{v.note.err}</span>}
</div>
{v.note.list.length > 0 && (<div style={css(`display: flex; flex-direction: column; margin-top: 10px; max-height: 340px; overflow-y: auto`)}>
{v.note.list.map(n => (<div key={n.id} style={css(`border-top: 1px solid #E3E6EA; padding: 10px 0`)}>
<div style={css(`display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px`)}>
<span style={css(`font-size: 12px; font-weight: 800; color: #59616B`)}>{n.when} · {n.by} 코치{n.mine ? (n.shared ? ' · 함께 보는 메모' : ' · 나만 보는 메모') : ''}</span>
{n.mine && !n.edit && (<span style={css(`display: flex; gap: 2px`)}>
<button onClick={n.startEdit} style={css(`border: 0; background: transparent; padding: 6px 8px; font: inherit; font-size: 12px; font-weight: 800; color: #59616B; cursor: pointer`)}>수정</button>
<button onClick={n.remove} style={css(`border: 0; background: transparent; padding: 6px 8px; font: inherit; font-size: 12px; font-weight: 800; color: ${n.delArmed ? '#B42335' : '#59616B'}; cursor: pointer`)}>{n.delLabel}</button>
</span>)}
</div>
{n.edit ? (<>
<textarea aria-label="메모 수정" value={n.edit.text} onChange={n.onEdit} maxLength={2000} rows={3} style={css(`width: 100%; box-sizing: border-box; border: 1px solid #1F2328; border-radius: 12px; background: #fff; padding: 10px 12px; font: inherit; font-size: 16px; line-height: 1.5; resize: vertical`)} />
<div style={css(`display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 6px; margin-top: 4px`)}>
<span style={css(`margin-right: auto`)}><label style={css(`display: inline-flex; align-items: center; gap: 7px; min-height: 40px; font-size: 13px; font-weight: 800; color: #1F2328; cursor: pointer`)}><input type="checkbox" checked={n.edit.shared} onChange={n.onEditShared} style={css(`width: 17px; height: 17px; margin: 0; accent-color: #1F2328`)} />담당 코치 함께 보기</label></span>
<button onClick={n.cancel} style={css(`border: 1px solid #D5D8DD; background: #fff; border-radius: 10px; padding: 0 14px; min-height: 36px; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer`)}>취소</button>
<button onClick={n.saveEdit} style={css(`border: 0; background: #1F2328; color: #fff; border-radius: 10px; padding: 0 14px; min-height: 36px; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer`)}>저장</button>
</div></>) : (<div style={css(`font-size: 14px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere`)}>{n.body}</div>)}
</div>))}
</div>)}
</div>)}

<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; padding: 18px 2px`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: center; gap: 8px`)}><h2 style={css(`margin: 0; font-size: 16px`)}>스타트 체크</h2><span style={css(`font-size: 11px; font-weight: 800; color: ${v.sc.tagFg}; border: 1px solid ${v.sc.tagFg}; border-radius: 999px; padding: 2px 8px`)}>{v.sc.tag}</span></div>
{(v.sc.done) ? (<>
<div style={css(`margin-top: 10px; font-size: 20px; font-weight: 900; color: #D6304A`)}>{v.sc.type}</div>
<div style={css(`display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 10px`)}>
{(v.sc.scores || []).map((x, _i0) => (<Fragment key={_i0}><div style={css(`background: #F5F6F8; border-radius: 8px; padding: 8px 6px; text-align: center`)}><div style={css(`font-size: 11px; font-weight: 800; color: #59616B`)}>{x.a}</div><div style={css(`font-size: 17px; font-weight: 900; color: ${x.low ? '#D6304A' : '#1F2328'}`)}>{x.v}</div></div></Fragment>))}
</div>
<p style={css(`margin: 10px 0 0; font-size: 13px; color: #59616B; line-height: 1.6`)}>{v.sc.curNote}</p>
</>) : (<p style={css(`margin: 8px 0 0; font-size: 13px; color: #59616B; line-height: 1.6`)}>{v.sc.note}</p>)}
<a href={v.sc.href} style={css(`display: block; margin-top: 12px; text-align: center; border: 1.5px solid #1F2328; color: #1F2328; text-decoration: none; border-radius: 10px; padding: 11px; font-size: 14px; font-weight: 800`)}>{v.sc.btn}</a>
</div>

<div style={css(`display: flex; gap: 10px; flex-wrap: wrap`)}>
<a href={v.cur.reportHref} style={css(`flex: 1; text-align: center; background: #D6304A; color: #fff; text-decoration: none; border-radius: 10px; padding: 14px; font-weight: 800`)}>학부모 리포트 만들기</a>
<button disabled title="다음 단계에서 연결돼요" style={css(`flex: 1; border: 1px solid #B7BDC5; background: #fff; color: #8A929C; border-radius: 10px; padding: 14px; font-weight: 800; min-height: 44px; cursor: default`)}>응원 푸시 (준비 중)</button>
</div>
<div style={css(`display: flex; justify-content: flex-end`)}>
<button onClick={v.cur.remove} style={css(`border: 0; background: transparent; color: ${v.cur.terminated ? '#B42335' : '#8A929C'}; font-size: 12px; font-weight: 800; padding: 6px 2px; min-height: 32px`)}>{v.cur.removeLabel}</button>
</div>
</section>
</div>
</>)}
</div>
</div>
  </>);
}
