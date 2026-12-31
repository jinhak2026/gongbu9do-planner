import { Fragment } from 'react';
import { css } from '../css.js';
import { U } from '../units.jsx';
import EmotionPicker from '../EmotionPicker.jsx';
import EmotionLog from '../EmotionLog.jsx';
import BookCalc from '../BookCalc.jsx';
import HomeworkTab from '../HomeworkTab.jsx';

export default function MainView(v) {
  return (<>
<div style={css(`font-family: 'SUIT', system-ui, sans-serif; color: #1F2328; background: #F5F6F8; min-height: 1180px; box-sizing: border-box; padding: 20px 16px 40px`)}>
<div style={css(`max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; position: relative`)}>
{v.bookCalc && v.isWeek && <BookCalc {...v.bookCalc} />}
{v.rtPop && (<div data-rtpop="1" role="dialog" aria-label={v.rtPop.title + ' 상세'} style={css(`position: fixed; z-index: 60; left: ${v.rtPop.left}; top: ${v.rtPop.top}; width: 248px; box-sizing: border-box; background: #fff; border-radius: 6px; box-shadow: 0 8px 28px rgba(31,35,40,.18); padding: 14px 14px 12px`)}>
<div style={css(`font-size: 15px; font-weight: 900`)}>{v.rtPop.title}</div>
<div style={css(`font-size: 12px; font-weight: 700; color: #59616B; margin: 2px 0 8px`)}>{v.rtPop.sub}</div>
{v.rtPop.items.map((r, i) => (<button key={i} onClick={r.flip} role="checkbox" aria-checked={r.f} style={css(`display: flex; align-items: center; gap: 8px; width: 100%; border: 0; border-top: 1px dotted #D5D9DE; background: transparent; padding: 9px 2px; text-align: left; font-family: inherit; cursor: pointer`)}>
<span style={css(`flex: 0 0 auto; width: 16px; height: 16px; box-sizing: border-box; border: 1.5px solid ${r.c}; background: ${r.f ? r.c : '#fff'}; color: #fff; font-size: 11px; font-weight: 900; line-height: 13px; text-align: center`)}>{r.f ? '✓' : ''}</span>
<span style={css(`flex: 1; min-width: 0; font-size: 13px; font-weight: ${r.f ? 800 : 500}; color: #1F2328`)}>{r.t}</span>
</button>))}
{v.rtPop.openBook && (<div style={css(`display: flex; justify-content: flex-end; margin-top: 8px`)}><button onClick={v.rtPop.openBook} style={css(`border: 0; background: #1F2328; color: #fff; padding: 8px 12px; font-size: 12.5px; font-weight: 800; font-family: inherit; cursor: pointer`)}>워크북에서 보기 ›</button></div>)}
</div>)}

<div style={css(`display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px`)}>
<div style={css(`display: flex; align-items: center; gap: 12px; flex-wrap: wrap`)}>
<img src="./logo.png" alt="성적향상 공부9도" style={css(`height: 40px; width: auto; display: block`)} />
{(v.isCoach) && (<>
<button onClick={v.backToCoach} style={css(`border: 1px solid #1F2328; background: #fff; border-radius: 999px; padding: 7px 14px; font-size: 13px; font-weight: 800; min-height: 36px`)}>← 회원 목록</button>
<span style={css(`font-size: 18px; font-weight: 900`)}>{v.studentName}</span>
</>)}
<div style={css(`display: flex; gap: 2px; background: #fff; border-radius: 999px; padding: 3px`)}>
{(v.tabs || []).map((t, _i0) => (<Fragment key={_i0}>
<button onClick={t.pick} style={css(`border: 0; border-radius: 999px; padding: 8px 16px; font-size: 14px; font-weight: 800; background: ${t.bg}; color: ${t.fg}; min-height: 36px`)}>{t.label}</button>
</Fragment>))}
</div>
<button onClick={v.pickScore} style={css(`border: 0; border-radius: 999px; padding: 8px 16px; font-size: 14px; font-weight: 800; background: ${v.scoreTabBg}; color: ${v.scoreTabFg}; min-height: 42px; box-shadow: inset 0 0 0 3px #fff`)}>성적</button>
{v.hasHw && (<button onClick={v.pickHw} style={css(`border: 0; border-radius: 999px; padding: 8px 16px; font-size: 14px; font-weight: 800; background: ${v.hwTabBg}; color: ${v.hwTabFg}; min-height: 42px; box-shadow: inset 0 0 0 3px #fff`)}>과제{v.hwOpen > 0 && <span className="hwn">{v.hwOpen}</span>}</button>)}
<button className="tk-m" onClick={v.toggleTimer} aria-label={v.timerAria} title={v.timerAria} style={css(`display: flex; align-items: center; gap: 8px; border: 0; border-radius: 999px; padding: 8px 14px; font-size: 14px; font-weight: 800; background: ${v.timerBg}; color: ${v.timerFg}; min-height: 36px`)}>
<span style={css(`width: 10px; height: 10px; border-radius: 3px; background: ${v.timerDot}`)}></span><span aria-hidden="true" style={css(`font-size: 11px; width: 12px; text-align: center`)}>{v.timerIcon}</span>{v.timerName} <span style={css(`font-variant-numeric: tabular-nums`)}>{v.clock}</span>
</button>
{(v.timerActive) && (<><button className="tk-m" onClick={v.stopTimer} aria-label="정지하고 기록" title="정지하고 기록" style={css(`display: flex; align-items: center; justify-content: center; border: 0; border-radius: 999px; width: 36px; min-height: 36px; padding: 0; background: #fff; color: #D6304A; font-size: 12px`)}>■</button></>)}
</div>
<div style={css(`display: flex; align-items: center; gap: 8px; flex-wrap: wrap`)}>
<span style={css(`font-size: 12px; font-weight: 700; color: ${v.saveColor}`)}>{v.saveText}</span>
{(v.isStudent) && (<>
<button onClick={v.openMe} style={css(`border: 0; border-radius: 999px; padding: 8px 6px; font-size: 13px; font-weight: 800; background: transparent; min-height: 36px`)}>{v.myName} 님</button>
</>)}
<EmotionPicker {...v.emo} />
{(v.openWorkbook) && (<button onClick={v.openWorkbook} style={css(`border: 0; border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 800; background: #fff; min-height: 36px`)}>워크북</button>)}
<button className="tk-d" onClick={v.toggleTimer} aria-label={v.timerAria} title={v.timerAria} style={css(`display: flex; align-items: center; gap: 8px; border: 0; border-radius: 999px; padding: 8px 14px; font-size: 14px; font-weight: 800; background: ${v.timerBg}; color: ${v.timerFg}; min-height: 36px`)}>
<span style={css(`width: 10px; height: 10px; border-radius: 3px; background: ${v.timerDot}`)}></span><span aria-hidden="true" style={css(`font-size: 11px; width: 12px; text-align: center`)}>{v.timerIcon}</span>{v.timerName} <span style={css(`font-variant-numeric: tabular-nums`)}>{v.clock}</span>
</button>
{(v.timerActive) && (<><button className="tk-d" onClick={v.stopTimer} aria-label="정지하고 기록" title="정지하고 기록" style={css(`display: flex; align-items: center; justify-content: center; border: 0; border-radius: 999px; width: 36px; min-height: 36px; padding: 0; background: #fff; color: #D6304A; font-size: 12px`)}>■</button></>)}
</div>
</div>

{(v.showInput) && (<>
<div style={css(`display: flex; flex-wrap: wrap; align-items: center; gap: 8px; background: ${v.nudge ? '#FFF4E5' : '#fff'}; border-radius: 14px; padding: 10px 12px; box-shadow: ${v.nudge ? '0 0 0 3px #EC912D' : 'none'}; transition: box-shadow .2s, background .2s; position: relative`)}>
<label htmlFor="newtask" style={css(`font-size: 12px; font-weight: 900; flex: 0 0 auto`)}>할 일 쓰기</label>
{(v.nudge) && (<><span role="status" style={css(`position: absolute; left: 12px; top: -30px; background: #EC912D; color: #fff; font-size: 12px; font-weight: 800; border-radius: 999px; padding: 5px 12px; white-space: nowrap`)}>먼저 여기에 할 일을 쓰고 날짜의 + 추가를 눌러 주세요</span></>)}
{(v.palette || []).map((p, _i0) => (<Fragment key={_i0}>
<button onClick={p.pick} style={css(`display: flex; align-items: center; gap: 5px; border: 1.5px solid ${p.ring}; background: #fff; border-radius: 999px; padding: 4px 10px 4px 6px; font-size: 12px; font-weight: 800; min-height: 32px`)}><span style={css(`width: 14px; height: 14px; border-radius: 999px; background: ${p.color}`)}></span>{p.name}</button>
</Fragment>))}
<div style={css(`position: relative; flex: 1 1 220px; min-width: 0; display: flex`)}>
<input id="newtask" value={v.newText} onChange={v.onNew} placeholder="예: 문제집 p.48–52" style={css(`flex: 1; min-width: 0; border: 1px solid #D5D8DD; border-radius: 10px; padding: 9px 40px 9px 12px; font-size: 14px`)} />
{(v.hasNew) && (<><button type="button" onClick={v.clearNew} aria-label="쓴 내용 지우기" title="쓴 내용 지우기" style={css(`position: absolute; right: 5px; top: 50%; transform: translateY(-50%); width: 28px; height: 28px; border: 0; border-radius: 999px; background: #E3E6EA; color: #59616B; font-size: 16px; font-weight: 800; line-height: 1; padding: 0`)}>×</button></>)}
</div>
<label htmlFor="newmin" style={css(`position: absolute; left: -9999px`)}>예상 시간</label>
<select id="newmin" value={v.newMin} onChange={v.onMin} style={css(`font-family: inherit; border: 1px solid #D5D8DD; border-radius: 10px; padding: 9px 8px; font-size: 14px; background: #fff; min-height: 40px`)}>
{(v.minOpts || []).map((o, _i0) => (<Fragment key={_i0}><option value={o.v}>{o.l}</option></Fragment>))}
</select>
<div style={css(`font-size: 12px; color: #59616B; font-weight: 700`)}>→ 아래 날짜의 + 를 누르면 그날에 들어가요</div>
</div>
</>)}

{v.isHw && <HomeworkTab {...v.hwTab} />}

{(v.isWeek) && (<>
<div data-bc-top="" style={css(`background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 24px; display: flex; flex-direction: column; gap: 16px`)}>
<div style={css(`display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; border-bottom: 1.5px solid #1F2328; padding-bottom: 14px`)}>
<div style={css(`display: flex; align-items: center; gap: 10px`)}>
<button aria-label="지난주" onClick={v.prevWeek} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&lt;</button>
<div style={css(`text-align: center`)}><div style={css(`font-size: 28px; font-weight: 900; letter-spacing: -1px`)}>{v.weekTitle}</div><div style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>{v.weekRange}</div></div>
<button aria-label="다음 주" onClick={v.nextWeek} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&gt;</button>
</div>
<div style={css(`display: flex; gap: 20px; flex-wrap: wrap`)}>
<div><div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1px; color: #59616B`)}>이번 주 계획</div><div style={css(`font-size: 22px; font-weight: 900`)}><U t={v.wkTotal + '개'} w={900} /></div></div>
<div><div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1px; color: #59616B`)}>완료</div><div style={css(`font-size: 22px; font-weight: 900; color: #D6304A`)}><U t={v.wkPct + '%'} w={900} /></div></div>
<div><div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1px; color: #59616B`)}>계획 시간</div><div style={css(`font-size: 22px; font-weight: 900`)}><U t={v.wkPlan} w={900} /></div></div>
</div>
</div>

<div style={css(`display: flex; flex-direction: column; gap: 8px`)}>
<div style={css(`display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px`)}>
<div style={css(`font-size: 12px; font-weight: 900`)}>자주 쓰는 일정 <span style={css(`font-weight: 700; color: #59616B`)}>· 끌어서 날짜에 놓거나, 골라서 한 번에 넣기</span></div>
<div style={css(`display: flex; gap: 6px; flex-wrap: wrap`)}>
<button onClick={v.fillWeekdays} style={css(`border: 1px solid #1F2328; background: ${v.qBtnBg}; color: ${v.qBtnFg}; border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 800; min-height: 32px`)}>월~금 매일 넣기</button>
<button onClick={v.fillWeek} style={css(`border: 1px solid #1F2328; background: ${v.qBtnBg}; color: ${v.qBtnFg}; border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 800; min-height: 32px`)}>일주일 매일 넣기</button>
</div>
</div>
<div style={css(`display: flex; gap: 6px; flex-wrap: wrap; align-items: center`)}>
{(v.presets || []).map((q, _i0) => (<Fragment key={_i0}>
<div className="task" draggable="true" onDragStart={q.dragStart} onDragEnd={q.dragEnd} style={css(`display: flex; align-items: center; border: 1.5px solid ${q.ring}; background: ${q.bg}; border-radius: 10px; min-height: 36px`)}>
<button onClick={q.pick} style={css(`display: flex; align-items: center; gap: 6px; border: 0; background: transparent; padding: 6px 4px 6px 10px; font-size: 13px; font-weight: 700; min-height: 34px; cursor: inherit`)}>
<span style={css(`width: 8px; height: 8px; border-radius: 999px; background: ${q.color}`)}></span>{q.text}<span style={css(`font-size: 11px; color: #59616B`)}>{q.min}</span>
</button>
<button className="del" aria-label="자주 쓰는 일정에서 삭제" onClick={q.remove} style={css(`border: 0; background: transparent; color: #8A929C; font-size: 16px; font-weight: 700; width: 26px; height: 34px; padding: 0 4px 0 0`)}>×</button>
</div>
</Fragment>))}
<button onClick={v.savePreset} style={css(`border: 1px dashed #B7BDC5; background: transparent; border-radius: 10px; padding: 6px 10px; font-size: 13px; font-weight: 800; color: #59616B; min-height: 36px`)}>+ 위에 쓴 할 일 저장</button>
</div>
</div>

<div style={css(`overflow-x: auto`)}>
<div style={css(`display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); min-width: 980px; border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; border-radius: 0; overflow: hidden`)}>
{(v.weekDays || []).map((d, _i0) => (<Fragment key={_i0}>
<div onDragOver={d.over} onDrop={d.drop} style={css(`border-right: ${d.line}; display: flex; flex-direction: column; min-height: 460px; background: ${d.bg}; outline: ${d.outline}; outline-offset: -3px`)}>
<div style={css(`display: flex; align-items: flex-start; border-bottom: 1.5px solid #1F2328; min-height: 64px`)}>
<button onClick={d.open} style={css(`flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 10px 4px 8px 10px; min-height: 64px`)}>
<div style={css(`display: flex; align-items: baseline; gap: 6px`)}><span style={css(`font-size: 22px; font-weight: 900; color: ${d.nc}`)}>{d.n}</span><span style={css(`font-size: 13px; font-weight: 800; color: ${d.nc}`)}>{d.dow}</span></div>
<div style={css(`font-size: 11px; font-weight: 800; color: #D6304A; min-height: 14px`)}>{d.ev}</div>
</button>
{(d.isClass) && (<>
<img src="./mark.svg" alt="수업일" title="수업일 · 끌어서 다른 날로 옮기기" draggable="true" onDragStart={d.classDragStart} onDragEnd={d.classDragEnd} style={css(`height: 28px; width: auto; margin: 10px 8px 0 0; flex: 0 0 auto`)} />
</>)}
</div>
<div style={css(`display: flex; flex-direction: column; flex: 1`)}>
{(d.tasks || []).map((k, _i2) => (<Fragment key={_i2}>
<div className={k.hw ? 'task hwt' : 'task'} data-task="1" data-rtbtn={k.rtCount ? '1' : undefined} aria-haspopup={k.rtCount ? 'dialog' : undefined} draggable={k.hw || k.editing ? 'false' : 'true'} onDragStart={k.dragStart} onDragEnd={k.dragEnd} onDragOver={k.over} onDrop={k.drop} onClick={k.pick} style={css(`border-bottom: 1px solid #E3E6EA; border-top: ${k.dropLine}; padding: 7px 8px; cursor: pointer; opacity: ${k.op}; background: ${k.open ? '#F1F2F4' : 'transparent'}; min-width: 0`)}>
{(k.editing) ? (<input autoFocus aria-label="할 일 고치기" value={k.editText} onChange={k.onEdit} onBlur={k.commitEdit} onKeyDown={k.editKey} onClick={e => e.stopPropagation()} style={css(`display: block; width: 100%; box-sizing: border-box; font-size: 13px; font-weight: 600; font-family: inherit; border: 1.5px solid #1F2328; border-radius: 6px; padding: 4px 6px`)} />) : (<div style={css(`display: flex; align-items: ${k.open ? 'flex-start' : 'center'}; gap: 5px; min-width: 0`)}>
<span style={css(`flex: 0 0 auto; font-size: 10.5px; font-weight: 900; line-height: 16px; padding: 0 5px; border-radius: 4px; background: ${k.color}; color: #1F2328; white-space: nowrap; margin-top: ${k.open ? '1px' : '0'}`)}>{k.subjName}</span>
{k.hw && (<span style={css(`flex: 0 0 auto; font-size: 11px; font-weight: 900; color: #C2253F`)}>과제</span>)}
<span style={css(`flex: 1; min-width: 0; font-size: 13px; line-height: 1.4; font-weight: 600; color: ${k.done ? '#8A929C' : '#1F2328'}; text-decoration: ${k.done ? 'line-through' : 'none'}; ${k.open ? 'white-space: normal; word-break: break-all' : 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis'}`)}>{k.text}</span>
{(k.weekly) && (<span style={css(`flex: 0 0 auto; font-size: 10.5px; font-weight: 700; color: #59616B; line-height: 18px`)}>매주</span>)}
{(k.rtCount) && (<span style={css(`flex: 0 0 auto; font-size: 10.5px; font-weight: 800; color: #59616B; line-height: 18px`)}>{k.rtCount}</span>)}
</div>)}
{(k.open && !k.editing && k.weekly && k.openWeekly) && (<button onClick={k.openWeekly} style={css(`border: 0; background: transparent; padding: 6px 0 2px; font-size: 12px; font-weight: 700; color: #59616B; text-decoration: underline; text-align: left`)}>매주 할 일 고치기</button>)}
{(k.open && !k.editing) && (<div style={css(`display: flex; margin-top: 4px; border-top: 1px solid #E3E6EA; padding-top: 2px`)}>
<button className="tka" onClick={k.toggle} aria-label={k.done ? '완료 취소' : '완료'} title={k.done ? '완료 취소' : '완료'} style={css(`color: ${k.done ? '#59616B' : '#17804F'}`)}>{k.done ? (<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>) : (<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" /></svg>)}</button>
<button className="tka" onClick={k.edit} aria-label="수정" title="수정"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg></button>
<button className="tka" onClick={k.del} aria-label={k.delArmed ? '한 번 더 눌러 삭제' : '삭제'} title={k.delArmed ? '한 번 더 눌러 삭제' : '삭제'} style={css(`color: ${k.delArmed ? '#fff' : '#59616B'}; background: ${k.delArmed ? '#D6304A' : 'transparent'}`)}><svg viewBox="0 0 24 24"><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" /><path d="M9 7V4h6v3" /></svg></button>
</div>)}
{(k.delArmed) && (<div style={css(`margin-top: 4px; text-align: right; font-size: 11px; font-weight: 800; color: #D6304A`)}>한 번 더 누르면 삭제돼요</div>)}
</div>
</Fragment>))}
<button onClick={d.add} aria-label={d.addLabel} style={css(`border: 0; background: transparent; color: #8A929C; font-size: 13px; font-weight: 800; text-align: left; padding: 10px; min-height: 40px`)}>+ 추가</button>
</div>
{(d.emo && d.emo.length > 0) && (<div aria-label={'감정 기록: ' + d.emo.map(e => e.t).join(', ')} style={css(`display: flex; justify-content: flex-end; gap: 3px; padding: 0 10px 6px`)}>{d.emo.map((e, _i3) => (<i key={_i3} title={e.t} style={css(`width: 8px; height: 8px; border-radius: 999px; background: ${e.c}`)} />))}</div>)}
<div style={css(`border-top: 1px solid #E3E6EA; padding: 8px 10px; font-size: 12px; line-height: 18px; min-height: 35px; box-sizing: border-box; font-weight: 800; color: #59616B; display: flex; align-items: center; justify-content: space-between`)}><span>{d.doneTxt}</span><span><U t={d.study} w={800} /></span></div>
</div>
</Fragment>))}
</div>
</div>
<div style={css(`font-size: 12px; color: #59616B; font-weight: 700`)}>할 일을 누르면 완료 · 수정 · 삭제를 할 수 있어요. 할 일을 끌어서 다른 날짜나 순서로 옮겨요. 날짜를 누르면 그날의 일간 플래너로 이동하고, 여기서 바꾼 것은 일간·월간에도 바로 반영돼요.</div>
</div>
</>)}

{(v.isDay) && (<>
<div data-bc-top="" style={css(`background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 28px 28px 24px; display: flex; flex-direction: column; gap: 18px`)}>
<div style={css(`display: flex; flex-wrap: wrap; gap: 14px; align-items: stretch`)}>
<div style={css(`flex: 1 1 260px; display: flex; align-items: center; gap: 10px`)}>
<button aria-label="이전 날" onClick={v.prevDay} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&lt;</button>
<div style={css(`display: flex; align-items: center; gap: 8px`)}>
<div style={css(`display: flex; flex-direction: column; align-items: flex-end`)}><div style={css(`font-size: 15px; font-weight: 900; color: ${v.dayDowColor}; line-height: 1`)}>{v.dayDow}</div><div style={css(`font-size: 40px; font-weight: 900; letter-spacing: -1.5px; line-height: 1.1`)}>{v.dayTitle}</div></div>
{(v.dayIsClass) && (<><img src="./mark.svg" alt="수업일" style={css(`height: 32px; width: auto; display: block`)} /></>)}
</div>
<button aria-label="다음 날" onClick={v.nextDay} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&gt;</button>
</div>
<div style={css(`flex: 1 1 220px; border-top: 2px solid #1F2328; padding: 12px 2px; display: flex; flex-direction: column; gap: 6px`)}>
<div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1.5px`)}>D-DAY</div>
{(v.noDd) && (<><div style={css(`font-size: 13px; font-weight: 700; color: #59616B; line-height: 1.5`)}>아래 주요 일정에서 "D-day로 표시"를 켜면 여기에 나와요</div></>)}
{(v.ddays || []).map((d, _i0) => (<Fragment key={_i0}>
<div style={css(`display: flex; align-items: baseline; gap: 10px`)}><span style={css(`font-size: 22px; font-weight: 900; color: #D6304A; min-width: 56px`)}>{d.n}</span><span style={css(`font-size: 14px; font-weight: 700`)}>{d.name}</span></div>
</Fragment>))}
</div>
<div style={css(`flex: 1 1 220px; border-top: 2px solid #1F2328; padding: 12px 2px`)}>
<div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1.5px`)}>TOTAL</div>
<div style={css(`font-size: 40px; font-weight: 900; letter-spacing: -1px; margin-top: 4px; font-variant-numeric: tabular-nums`)}>{v.totalH}<span style={css(`font-size: 0.72em; font-weight: 800; margin-left: 1px`)}>H</span> {v.totalM}<span style={css(`font-size: 0.72em; font-weight: 800; margin-left: 1px`)}>M</span></div>
<div style={css(`font-size: 12px; font-weight: 700; color: #59616B`)}>계획 <U t={v.planH} w={700} /> · 달성 <U t={v.pct + '%'} w={700} /></div>
</div>
</div>
<div style={css(`display: flex; align-items: center; gap: 12px; border-top: 1.5px solid #1F2328; border-bottom: 1px solid #D5D8DD; padding: 10px 0`)}>
<label htmlFor="dayev" style={css(`font-size: 12px; font-weight: 900; flex: 0 0 auto`)}>주요 일정</label>
<input id="dayev" value={v.dayEv} onChange={v.onDayEv} style={css(`flex: 1; min-width: 0; border: 0; background: transparent; font-size: 16px; font-weight: 700; padding: 6px 0; color: #D6304A`)} />
<label style={css(`display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 800; flex: 0 0 auto; cursor: pointer; opacity: ${v.ddOp}`)}><input type="checkbox" checked={v.dayIsDd} onChange={v.toggleDd} style={css(`width: 18px; height: 18px; accent-color: #1F2328`)} />D-day로 표시</label>
</div>
<div style={css(`display: flex; flex-wrap: wrap; gap: 22px; align-items: flex-start`)}>
<div style={css(`flex: 1 1 420px; min-width: 0`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #1F2328; padding-bottom: 8px`)}>
<div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1.5px`)}>TASKS</div>
<div style={css(`display: flex; align-items: center; gap: 10px`)}>
<div style={css(`font-size: 12px; font-weight: 700; color: #59616B`)}>{v.dDoneTxt}</div>
</div>
</div>
{(v.dayTasks || []).map((k, _i0) => (<Fragment key={_i0}>
<div className={k.hw ? 'task hwt' : 'task'} draggable={k.editing ? 'false' : k.drag} onDragStart={k.dragStart} onDragEnd={k.dragEnd} onDragOver={k.over} onDrop={k.drop} style={css(`display: flex; align-items: center; border-bottom: 1px solid #E3E6EA; border-top: ${k.dropLine}; min-height: 44px; cursor: ${k.cursor}; opacity: ${k.op}`)}>
<div style={css(`flex: 0 0 32px; font-size: 13px; font-weight: 900; border-right: 1px solid #E3E6EA; align-self: stretch; display: flex; align-items: center; justify-content: center`)}>{k.subjCol}</div>
<div style={css(`flex: 1; min-width: 0; padding: 0 10px; font-size: 15px; font-weight: 600`)}>{(k.real && k.editing) ? (<input autoFocus aria-label="할 일 고치기" value={k.editText} onChange={k.onEdit} onBlur={k.commitEdit} onKeyDown={k.editKey} style={css(`width: 100%; box-sizing: border-box; font-size: 15px; font-weight: 600; font-family: inherit; border: 1.5px solid #1F2328; border-radius: 6px; padding: 6px 8px`)} />) : (<span onClick={k.real ? k.startEdit : undefined} title={k.hw ? '눌러서 과제 열기' : k.real ? '눌러서 고치기' : undefined} style={css(`background: ${k.hl}; padding: 2px 4px; border-radius: 3px; cursor: ${k.hw ? 'pointer' : k.real ? 'text' : 'default'}`)}>{k.hw && <b style={css(`font-size: 12px; font-weight: 900; color: #C2253F; margin-right: 6px`)}>과제</b>}{k.text}</span>)}</div>
{(k.weekly) && (k.openWeekly ? <button onClick={k.openWeekly} title="매주 할 일 고치기" style={css(`flex: 0 0 auto; border: 0; background: transparent; padding: 8px; font-size: 12px; font-weight: 700; color: #59616B; text-decoration: underline`)}>매주</button> : <span style={css(`flex: 0 0 auto; padding: 8px; font-size: 12px; color: #59616B`)}>매주</span>)}
<div style={css(`flex: 0 0 auto; font-size: 12px; color: #59616B; padding-right: 8px`)}>{k.min}</div>
{(k.real) && (<>
{(k.rtCount) && (<span style={css(`flex: 0 0 auto; font-size: 12px; font-weight: 800; color: #59616B; padding-right: 4px`)}>{k.rtCount}</span>)}
<button aria-label={k.hw ? '과제 열기' : k.rtCount ? '루틴 완료 표시 열기' : '완료 표시'} data-rtbtn={k.rtCount ? '1' : undefined} onClick={k.toggle} style={css(`flex: 0 0 44px; height: 44px; border: 0; background: transparent; display: flex; align-items: center; justify-content: center`)}>
<span style={css(`width: 15px; height: 15px; border-radius: 4px; border: 1.3px solid #1F2328; background: ${k.box}; color: #fff; font-size: 10px; font-weight: 900; line-height: 13px; text-align: center; box-sizing: border-box`)}>{k.mark}</span>
</button>
{!k.hw && <button className="del" aria-label="삭제" onClick={k.remove} style={css(`flex: 0 0 36px; height: 44px; border: 0; background: transparent; color: #8A929C; font-size: 18px; font-weight: 700`)}>×</button>}
</>)}
</div>
</Fragment>))}
<div style={css(`display: flex; align-items: center; gap: 6px; border-bottom: 1px solid #E3E6EA; min-height: 44px; padding: 4px 0`)}>
<label htmlFor="dsubj" style={css(`position: absolute; left: -9999px`)}>과목</label>
<select id="dsubj" value={v.selKey} onChange={v.onSel} style={css(`flex: 0 0 auto; font-family: inherit; border: 0; border-right: 1px solid #E3E6EA; background: transparent; font-size: 13px; font-weight: 900; padding: 6px 2px; width: 44px`)}>{(v.subjAb || []).map((o, _i0) => (<Fragment key={_i0}><option value={o.v}>{o.l}</option></Fragment>))}</select>
<label htmlFor="dtext" style={css(`position: absolute; left: -9999px`)}>할 일</label>
<input id="dtext" value={v.newText} onChange={v.onNew} onKeyDown={v.onDayKey} placeholder="+ 작성 후 Enter" style={css(`flex: 1; min-width: 0; border: 0; background: transparent; font-size: 15px; font-weight: 600; padding: 8px 6px`)} />
<label htmlFor="dmin" style={css(`position: absolute; left: -9999px`)}>예상 시간</label>
<select id="dmin" value={v.newMin} onChange={v.onMin} style={css(`flex: 0 0 auto; font-family: inherit; border: 0; background: transparent; font-size: 12px; color: #59616B; padding: 6px 2px`)}>{(v.minOpts || []).map((o, _i0) => (<Fragment key={_i0}><option value={o.v}>{o.l}</option></Fragment>))}</select>
<button onClick={v.addToday} style={css(`flex: 0 0 auto; border: 0; background: #1F2328; color: #fff; border-radius: 8px; padding: 0 12px; height: 34px; font-size: 13px; font-weight: 800`)}>추가</button>
</div>
{(v.dayBlanks || []).map((b, _i0) => (<Fragment key={_i0}><div onDragOver={b.over} onDrop={b.drop} style={css(`border-bottom: 1px solid #E3E6EA; height: 44px`)}></div></Fragment>))}
</div>
<div style={css(`flex: 0 1 390px; min-width: 0; max-width: 100%`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #1F2328; padding-bottom: 8px`)}>
<div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1.5px`)}>TIME TABLE</div>
{(v.timerDayTotal) && (<><div style={css(`font-size: 12px; font-weight: 800; color: #59616B`)}>타이머 <b style={css(`color: #1F2328; font-variant-numeric: tabular-nums`)}>{v.timerDayTotal}</b></div></>)}
</div>
<div style={css(`display: flex; gap: 5px; flex-wrap: wrap; margin-top: 10px`)}>
{(v.palette || []).map((p, _i0) => (<Fragment key={_i0}>
<button onClick={p.pick} style={css(`display: flex; align-items: center; gap: 4px; border: 1.5px solid ${p.ring}; background: #fff; border-radius: 999px; padding: 4px 8px 4px 5px; font-size: 12px; font-weight: 800; min-height: 32px`)}><span style={css(`width: 14px; height: 14px; border-radius: 999px; background: ${p.color}`)}></span>{p.name}</button>
</Fragment>))}
</div>
<div style={css(`border-top: 2px solid #1F2328; border-bottom: 1px solid #1F2328; border-radius: 0; overflow: hidden; background: #fff; margin-top: 10px`)}>
{(v.rows || []).map((r, _i0) => (<Fragment key={_i0}>
<div style={css(`display: flex; border-bottom: 1px solid #E3E6EA`)}>
<div style={css(`flex: 0 0 30px; font-size: 11px; font-weight: 800; color: #59616B; text-align: center; line-height: 24px; border-right: 1.5px solid #1F2328`)}>{r.h}</div>
{(r.cells || []).map((c, _i2) => (<Fragment key={_i2}>
<button aria-label={c.label} onClick={c.toggle} style={css(`flex: 1; height: 24px; border: 0; border-right: ${c.line}; background: #fff; padding: 3px 0`)}><span style={css(`display: block; height: 100%; background: ${c.bg}`)}></span></button>
</Fragment>))}
</div>
</Fragment>))}
</div>
{(v.timerLogs && v.timerLogs.length > 0) && (<>
<div style={css(`margin-top: 10px; display: flex; flex-direction: column`)}>
<div style={css(`font-size: 11px; font-weight: 900; letter-spacing: 1.5px; padding-bottom: 6px; border-bottom: 1.5px solid #1F2328`)}>타이머 기록</div>
{v.timerLogs.map((g, _i3) => (<Fragment key={_i3}>
<div style={css(`display: flex; align-items: center; gap: 8px; padding: 6px 2px; border-bottom: 1px solid #E3E6EA; font-size: 12px; font-weight: 700`)}>
<span style={css(`width: 8px; height: 8px; border-radius: 2px; background: ${g.color}; flex: none`)}></span>
<span style={css(`flex: none; width: 34px; font-weight: 800`)}>{g.name}</span>
<span style={css(`flex: 1; color: #59616B; font-variant-numeric: tabular-nums`)}>{g.range}</span>
<span style={css(`font-weight: 900; font-variant-numeric: tabular-nums`)}>{g.min}</span>
<button className="del" aria-label="타이머 기록 삭제" onClick={g.remove} style={css(`border: 0; background: transparent; color: #8A929C; font-size: 15px; font-weight: 700; width: 22px; height: 24px; padding: 0`)}>×</button>
</div>
</Fragment>))}
</div>
</>)}
</div>
</div>
<div style={css(`border-top: 2px solid #1F2328; padding: 12px 2px`)}>
<label htmlFor="fb" style={css(`display: block; font-size: 11px; font-weight: 900; letter-spacing: 1.5px`)}>MEMO</label>
<textarea id="fb" value={v.fbText} onChange={v.onFb} rows={2} placeholder="오늘 기억할 것, 다음 수업에 이야기할 것 등을 자유롭게 적어요" style={css(`width: 100%; box-sizing: border-box; margin-top: 8px; border: 0; border-bottom: 1px dashed #D5D8DD; resize: vertical; font-family: inherit; font-size: 15px; line-height: 1.6; font-weight: 600; padding: 4px 0; background: transparent`)} />

</div>
</div>
</>)}

{(v.isMonth) && (<>
<div data-bc-top="" style={css(`background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 24px`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-bottom: 1.5px solid #1F2328; padding-bottom: 12px`)}>
<div style={css(`display: flex; align-items: center; gap: 10px`)}>
<button aria-label="지난달" onClick={v.prevMonth} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&lt;</button>
<div style={css(`font-size: 28px; font-weight: 900; letter-spacing: -1px`)}>{v.monthTitle}</div>
<button aria-label="다음 달" onClick={v.nextMonth} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&gt;</button>
</div>
<div style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>이번 달 계획 <U t={v.moTotal + '개'} w={700} /> · 완료 <U t={v.moPct + '%'} w={700} /> · 빨간 글씨 = 학교 일정</div>
</div>
<div style={css(`overflow-x: auto`)}>
<div style={css(`display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); min-width: 760px`)}>
{(v.week || []).map((w, _i0) => (<Fragment key={_i0}><div style={css(`font-size: 13px; font-weight: 900; padding: 8px 6px; color: ${w.c}`)}>{w.d}</div></Fragment>))}
{(v.days || []).map((d, _i0) => (<Fragment key={_i0}>
<button onClick={d.open} style={css(`min-height: 104px; border: 0; border-top: 1px solid #E3E6EA; padding: 6px; box-sizing: border-box; background: ${d.bg}; text-align: left; display: flex; flex-direction: column; gap: 3px; align-items: stretch`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: baseline`)}><span style={css(`display: flex; align-items: center; gap: 4px`)}><span style={css(`font-size: 14px; font-weight: 900; color: ${d.nc}`)}>{d.n}</span>{(d.isClass) && (<><img src="./mark.svg" alt="수업일" style={css(`height: 16px; width: auto`)} /></>)}</span><span style={css(`font-size: 10px; font-weight: 800; color: #59616B`)}>{d.ratio}</span></div>
<div style={css(`font-size: 11px; font-weight: 800; color: #D6304A`)}>{d.ev}</div>
<div style={css(`display: flex; flex-wrap: wrap; gap: 3px`)}>
{(d.subs || []).map((s, _i2) => (<Fragment key={_i2}><span style={css(`font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 4px; background: ${s.color}`)}>{s.t}</span></Fragment>))}
</div>
</button>
</Fragment>))}
</div>
</div>
</div>
</>)}

{(v.isStats) && (<>
<div data-bc-top="" style={css(`background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 28px; display: flex; flex-direction: column; gap: 22px`)}>
<div style={css(`display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; border-bottom: 1.5px solid #1F2328; padding-bottom: 12px`)}>
<div style={css(`display: flex; align-items: center; gap: 10px`)}>
<button aria-label="지난해" onClick={v.prevYear} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&lt;</button>
<div style={css(`font-size: 28px; font-weight: 900; letter-spacing: -1px`)}>{v.statsYear}년</div>
<button aria-label="다음 해" onClick={v.nextYear} style={css(`border: 0; background: transparent; width: 36px; height: 44px; font-size: 22px; font-weight: 700; color: #59616B; padding: 0`)}>&gt;</button>
</div>
<div style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>처음 시작한 날부터 전체 누적 <b style={css(`color: #1F2328`)}><U t={v.allTime} w={700} /></b></div>
</div>
{(v.yearEmpty) && (<><div style={css(`font-size: 14px; font-weight: 700; color: #59616B`)}>아직 이 해의 기록이 없어요. 1월 1일부터 새로 쌓여요.</div></>)}
<div style={css(`display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px`)}>
{(v.kpis || []).map((s, _i0) => (<Fragment key={_i0}>
<div style={css(`border-top: 2px solid #1F2328; padding: 12px 2px`)}><div style={css(`font-size: 12px; font-weight: 900`)}>{s.l}</div><div style={css(`font-size: 30px; font-weight: 900; letter-spacing: -1px; margin-top: 4px`)}><U t={s.v} w={900} /></div></div>
</Fragment>))}
</div>
<div>
<div style={css(`font-size: 13px; font-weight: 900; border-bottom: 1.5px solid #1F2328; padding-bottom: 8px`)}>{v.statsYear}년 월별 공부 시간 <span style={css(`color: #D6304A`)}>· 계획 달성률</span></div>
<div style={css(`display: flex; align-items: flex-end; gap: 10px; height: 214px; margin-top: 14px`)}>
{(v.months || []).map((mo, _i0) => (<Fragment key={_i0}>
<div style={css(`flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end`)}>
<div style={css(`font-size: 11px; font-weight: 800`)}><U t={mo.h} w={800} /></div>
<div style={css(`width: 100%; max-width: 40px; height: ${mo.px}px; background: ${mo.bg}; border-radius: 4px`)}></div>
<div style={css(`font-size: 11px; font-weight: 700; color: #59616B`)}>{mo.m}</div>
<div style={css(`font-size: 11px; font-weight: 900; color: #D6304A`)}><U t={mo.r} w={900} /></div>
</div>
</Fragment>))}
</div>
</div>
</div>
<EmotionLog {...v.emo} />
</>)}

{(v.isScore) && (<>
<div data-bc-top="" style={css(`background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 30px rgba(31,35,40,0.08); padding: 24px; display: flex; flex-direction: column; gap: 22px`)}>
<div style={css(`display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 10px; border-bottom: 1.5px solid #1F2328; padding-bottom: 12px`)}>
<div><div style={css(`font-size: 28px; font-weight: 900; letter-spacing: -1px`)}>시험 성적</div><div style={css(`font-size: 13px; font-weight: 700; color: #59616B`)}>학교 시험, 모의고사, 학원·교재 테스트 등 본 시험은 모두 기록해요</div></div>
<div style={css(`display: flex; gap: 2px; background: #F1F2F4; border-radius: 999px; padding: 3px; flex-wrap: wrap`)}>
{(v.typeFilters || []).map((m, _i0) => (<Fragment key={_i0}><button onClick={m.pick} style={css(`border: 0; border-radius: 999px; padding: 7px 12px; font-size: 13px; font-weight: 800; background: ${m.bg}; color: ${m.fg}; min-height: 34px`)}>{m.l}</button></Fragment>))}
</div>
</div>

<div style={css(`display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start`)}>
<div ref={v.chartRef} style={css(`flex: 1 1 560px; min-width: 0`)}>
<div style={css(`display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 6px`)}>
<div style={css(`display: flex; align-items: center; gap: 6px`)}>
<button aria-label="이전 기간" onClick={v.chart.prev} style={css(`border: 1px solid #D5D8DD; background: #fff; border-radius: 8px; width: 32px; height: 32px; font-size: 14px; font-weight: 900; padding: 0`)}>‹</button>
<span style={css(`font-size: 13px; font-weight: 900; min-width: 120px; text-align: center`)}>{v.chart.range}</span>
<button aria-label="다음 기간" onClick={v.chart.next} style={css(`border: 1px solid #D5D8DD; background: #fff; border-radius: 8px; width: 32px; height: 32px; font-size: 14px; font-weight: 900; padding: 0`)}>›</button>
</div>
<div style={css(`display: flex; align-items: center; gap: 6px`)}>
<span style={css(`font-size: 11px; font-weight: 700; color: #8A929C`)}>끌어서 이동 · 휠로 확대/축소</span>
<button aria-label="축소" onClick={v.chart.zoomOut} style={css(`border: 1px solid #D5D8DD; background: #fff; border-radius: 8px; width: 32px; height: 32px; font-size: 16px; font-weight: 900; padding: 0`)}>−</button>
<button aria-label="확대" onClick={v.chart.zoomIn} style={css(`border: 1px solid #D5D8DD; background: #fff; border-radius: 8px; width: 32px; height: 32px; font-size: 16px; font-weight: 900; padding: 0`)}>+</button>
{(!v.chart.isDef) && (<button onClick={v.chart.reset} style={css(`border: 1px solid #1F2328; background: #fff; border-radius: 8px; height: 32px; padding: 0 10px; font-size: 12px; font-weight: 800`)}>최근 1년</button>)}
</div>
</div>
<div data-plot="1" onPointerDown={v.chart.onPointerDown} onPointerMove={v.chart.onPointerMove} onPointerUp={v.chart.onPointerUp} onPointerCancel={v.chart.onPointerCancel} style={css(`position: relative; width: 100%; height: 310px; margin: 6px 0 0; cursor: ${v.chart.cursor}; touch-action: pan-y; user-select: none`)}>
{(v.chart.grid || []).map((gl, _i0) => (<Fragment key={_i0}>
<div style={css(`position: absolute; left: 36px; right: 0; top: ${gl.y}px; border-top: 1px ${gl.style} #E3E6EA`)}></div>
<div style={css(`position: absolute; left: 0; width: 28px; top: ${gl.ty}px; font-size: 11px; font-weight: 700; color: #59616B; text-align: right`)}>{gl.v}</div>
</Fragment>))}
<div style={css(`position: absolute; inset: 0; clip-path: inset(0 0 0 36px)`)}>
{(v.chart.cols || []).map((cl, _i0) => (<Fragment key={_i0}>
<div style={css(`position: absolute; top: 10px; height: 260px; left: ${cl.x}px; border-left: 1px dotted #E3E6EA`)}></div>
</Fragment>))}
{(v.chart.xs || []).map((xl, _i0) => (<Fragment key={_i0}>
<div style={css(`position: absolute; top: 278px; left: ${xl.x}px; width: 44px; margin-left: -22px; text-align: center; font-size: 11px; font-weight: 700; color: #59616B; line-height: 1.3`)}>{xl.l}{(xl.sub) && (<div style={css(`font-size: 10px; color: #D6304A; font-weight: 800`)}>{xl.sub}</div>)}</div>
</Fragment>))}
{(v.chart.segs || []).map((sg, _i0) => (<Fragment key={_i0}>
<div style={css(`position: absolute; left: ${sg.x}px; top: ${sg.y}px; width: ${sg.w}px; height: 0; margin-top: ${sg.mt}px; border-top: ${sg.h}px dashed ${sg.c}; opacity: ${sg.op}; transform: rotate(${sg.a}deg); transform-origin: 0 50%`)}></div>
</Fragment>))}
{(v.chart.dots || []).map((dt, _i0) => (<Fragment key={_i0}>
<div title={dt.tip} style={css(`position: absolute; left: ${dt.x}px; top: ${dt.y}px; width: ${dt.r}px; height: ${dt.r}px; margin: ${dt.m}px 0 0 ${dt.m}px; box-sizing: border-box; opacity: ${dt.op}; ${dt.look}`)}></div>
</Fragment>))}
</div>
</div>
{(v.chart.shapeKey || []).length > 0 && (<div style={css(`display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 2px 0 0 40px; font-size: 11px; font-weight: 800; color: #59616B`)}>
{v.chart.shapeKey.map(sk => (<span key={sk.l} style={css(`color: #8A929C; font-weight: 700`)}>{sk.l}</span>))}
</div>)}
</div>
<div style={css(`flex: 0 1 260px; min-width: 220px; display: flex; flex-direction: column`)}>
<div style={css(`font-size: 12px; font-weight: 900; color: #59616B; padding-bottom: 6px`)}>과목을 누르면 그 과목만 강조돼요</div>
{(v.legend || []).map((lg, _i0) => (<Fragment key={_i0}>
<button onClick={lg.pick} style={css(`display: flex; align-items: center; gap: 10px; border: 0; border-top: 1px solid #E3E6EA; background: ${lg.bg}; padding: 10px 6px; min-height: 48px; text-align: left; opacity: ${lg.op}`)}>
<span style={css(`width: 18px; height: 4px; border-radius: 2px; background: ${lg.c}`)}></span>
<span style={css(`flex: 1; font-size: 14px; font-weight: 900`)}>{lg.name} <span style={css(`font-size: 11px; color: #59616B; font-weight: 700`)}>{lg.count}</span></span>
<span style={css(`font-size: 16px; font-weight: 900`)}>{lg.last}</span>
<span style={css(`width: 44px; text-align: right; font-size: 12px; font-weight: 800; color: ${lg.deltaColor}`)}>{lg.delta}</span>
</button>
</Fragment>))}
<div style={css(`font-size: 11px; color: #59616B; font-weight: 700; border-top: 1px solid #E3E6EA; padding-top: 8px`)}>최근 점수 · 추세(한 달에 몇 점씩), 100점 환산</div>
</div>
</div>

<div>
<div style={css(`font-size: 13px; font-weight: 900; border-bottom: 1.5px solid #1F2328; padding-bottom: 8px`)}>기록장 <span style={css(`font-size: 12px; font-weight: 700; color: #59616B`)}>· 최근에 본 시험을 적고 + 를 눌러요</span></div>
<div style={css(`overflow-x: auto`)}>
<div style={css(`min-width: 760px`)}>
<div style={css(`display: grid; grid-template-columns: 64px 70px 1.6fr 1fr 110px 60px 36px; gap: 8px; padding: 8px 0; font-size: 12px; font-weight: 900; color: #59616B; border-bottom: 1px solid #E3E6EA`)}>
<div>날짜</div><div>과목</div><div>시험 이름</div><div>종류</div><div>점수</div><div>등급</div><div></div>
</div>
<div style={css(`display: grid; grid-template-columns: 64px 70px 1.6fr 1fr 110px 60px 36px; gap: 8px; align-items: center; padding: 10px 0`)}>
<input aria-label="날짜" value={v.nt.date} onChange={v.nt.onDate} placeholder="12.15" style={css(`min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px 6px; font-size: 13px`)} />
<select aria-label="과목" value={v.nt.subj} onChange={v.nt.onSubj} style={css(`font-family: inherit; min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px 4px; font-size: 13px; background: #fff`)}>{(v.subjOpts || []).map((o, _i0) => (<Fragment key={_i0}><option value={o.v}>{o.l}</option></Fragment>))}</select>
<input aria-label="시험 이름" value={v.nt.name} onChange={v.nt.onName} placeholder="예: 학원 주간테스트 5회" style={css(`min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px; font-size: 13px`)} />
<select aria-label="종류" value={v.nt.type} onChange={v.nt.onType} style={css(`font-family: inherit; min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px 4px; font-size: 13px; background: #fff`)}>{(v.typeOpts || []).map((o, _i0) => (<Fragment key={_i0}><option value={o}>{o}</option></Fragment>))}</select>
<div style={css(`display: flex; align-items: center; gap: 4px; min-width: 0`)}>
<input aria-label="점수" value={v.nt.score} onChange={v.nt.onScore} inputMode="decimal" placeholder="점수" style={css(`width: 100%; min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px 4px; font-size: 13px; text-align: center`)} />
<span style={css(`font-size: 12px; color: #59616B`)}>/</span>
<input aria-label="만점" value={v.nt.max} onChange={v.nt.onMax} inputMode="decimal" style={css(`width: 100%; min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px 4px; font-size: 13px; text-align: center`)} />
</div>
<input aria-label="등급 (선택)" value={v.nt.grade} onChange={v.nt.onGrade} placeholder="선택" style={css(`min-width: 0; border: 1px solid #D5D8DD; border-radius: 8px; padding: 8px 4px; font-size: 13px; text-align: center`)} />
<button onClick={v.addTest} aria-label="기록 추가" style={css(`border: 0; background: #1F2328; color: #fff; border-radius: 8px; height: 38px; font-weight: 900`)}>+</button>
</div>
</div>
</div>
{(v.testAdded) && (<><div role="status" style={css(`font-size: 13px; font-weight: 800; color: #1F5FBF; padding: 2px 2px 0`)}>기록했어요 · 아래 '지금까지 기록한 시험'에서 볼 수 있어요</div></>)}
{(v.testCount > 0) && (<>
<button onClick={v.toggleHist} aria-expanded={v.histOpen} style={css(`display: flex; align-items: center; justify-content: space-between; width: 100%; margin-top: 14px; border: 0; border-top: 1.5px solid #1F2328; border-bottom: 1px solid #E3E6EA; background: transparent; padding: 12px 2px; min-height: 48px; font-size: 13px; font-weight: 900; text-align: left`)}>
<span>지금까지 기록한 시험 <span style={css(`color: #59616B; font-weight: 700`)}><U t={v.testCount + '개'} w={700} /></span></span><span style={css(`font-size: 12px; font-weight: 800; color: #59616B`)}>{v.histLabel}</span>
</button>
{(v.histOpen) && (<>
<div style={css(`overflow-x: auto`)}>
<div style={css(`min-width: 760px`)}>
<div style={css(`display: grid; grid-template-columns: 64px 70px 1.6fr 1fr 110px 60px 36px; gap: 8px; padding: 8px 0; font-size: 12px; font-weight: 900; color: #59616B; border-bottom: 1px solid #E3E6EA`)}>
<div>날짜</div><div>과목</div><div>시험 이름</div><div>종류</div><div>점수</div><div>등급</div><div></div>
</div>
{(v.testRows || []).map((r, _i0) => (<Fragment key={_i0}>
<div className="task" style={css(`display: grid; grid-template-columns: 64px 70px 1.6fr 1fr 110px 60px 36px; gap: 8px; align-items: center; min-height: 44px; border-bottom: 1px solid #E3E6EA; font-size: 14px`)}>
<div style={css(`font-weight: 700`)}>{r.date}</div>
<div><span style={css(`font-size: 12px; font-weight: 800; padding: 2px 6px; border-radius: 4px; background: ${r.color}`)}>{r.subj}</span></div>
<div style={css(`font-weight: 700`)}>{r.name}</div>
<div style={css(`font-size: 13px; color: #59616B; font-weight: 700`)}>{r.type}</div>
<div style={css(`font-weight: 800`)}>{r.score} <span style={css(`font-size: 12px; color: #59616B; font-weight: 700`)}>/ {r.max}</span></div>
<div style={css(`font-weight: 700`)}>{r.grade}</div>
<button className="del" aria-label="기록 삭제" onClick={r.remove} style={css(`border: 0; background: transparent; color: #8A929C; font-size: 18px; font-weight: 700; height: 40px`)}>×</button>
</div>
</Fragment>))}
</div>
</div>
</>)}
</>)}
</div>
</div>
</>)}

<footer style={css(`text-align: center; font-size: 12px; font-weight: 700; color: #8A929C; padding: 10px 0 6px; letter-spacing: 0.2px`)}>© {new Date().getFullYear()} 성적향상 공부9도. All rights reserved.</footer>
</div>
</div>
  </>);
}

