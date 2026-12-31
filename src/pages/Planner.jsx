import { DCLogic } from '../dc.js';
import { HAS_BOOK } from '../config.js';
import MainView from '../views/MainView.jsx';
import { emoCard } from '../emotion.js';
import { api } from '../backend.js';

const SUBJ = {
  kor: { name: '국어', ab: '국', color: '#FFD9DE' }, math: { name: '수학', ab: '수', color: '#D6E8FF' },
  eng: { name: '영어', ab: '영', color: '#D5F3E1' }, sci: { name: '과학', ab: '과', color: '#E8E0FF' },
  soc: { name: '사회', ab: '사', color: '#FFF1C4' }, etc: { name: '기타', ab: '기', color: '#FFE4D1' }
};
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const HOURS = [6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,0,1];
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const monday = k => { const d = parse(k); const w = (d.getDay() + 6) % 7; return shift(k, -w); };
const TODAY = key(new Date());
// 공부한 시간대의 10분 칸을 채움. 절반 넘게 공부한 칸만, 하나도 없으면 가장 길게 걸친 한 칸. 이미 칠한 칸은 그대로.
// 새벽 0~5시는 전날 타임테이블에 이어 붙음
export function addTimerCells(cells, start, end, subj) {
  const S = 600e3, slots = [];
  for (let b = Math.floor(start / S) * S; b < end; b += S) slots.push({ b, ov: Math.min(end, b + S) - Math.max(start, b) });
  if (!slots.length) return cells;
  let use = slots.filter(x => x.ov > S / 2);
  if (!use.length) use = [slots.reduce((m, x) => (x.ov > m.ov ? x : m))];
  const out = { ...cells };
  use.forEach(({ b }) => {
    const d = new Date(b), h = d.getHours(), ck = h + '-' + Math.floor(d.getMinutes() / 10);
    const day = new Date(d); if (h < 6) day.setDate(day.getDate() - 1);
    const k = key(day); const c = { ...(out[k] || {}) }; if (!c[ck]) c[ck] = subj; out[k] = c;
  });
  return out;
}
const NOW = new Date();
const PERSIST = ['timeLog', 'tasks', 'cells', 'events', 'ddSet', 'classDays', 'classTime', 'classMoves', 'tests', 'presets', 'feedback', 'emotions'];
const DEFAULTS = () => ({ timeLog: [], emotions: [], tasks: [], cells: {}, events: {}, ddSet: {}, classDays: [], classTime: '', classMoves: {}, tests: [], feedback: {},
  presets: [
    { id: 1, s: 'eng', text: '영단어 1 Day', min: 30 }, { id: 2, s: 'math', text: '수학 오답노트', min: 40 },
    { id: 5, s: 'etc', text: '학원 숙제', min: 60 }
  ] });
export default class Planner extends DCLogic {
  static View = MainView;
  constructor(p) {
    super(p);
    const data = { ...DEFAULTS(), ...(p.initial || {}) };
    this.state = { tab: 'week', date: TODAY, sel: 'math', running: false, sec: 0, newText: '', newMin: 0, typeFilter: '전체', focusSubj: null,
      nt: { date: (NOW.getMonth() + 1) + '.' + NOW.getDate(), subj: 'math', name: '', type: '학원 테스트', score: '', max: '100', grade: '' },
      hw: null, hwSel: null, hwErr: '',
      dragId: null, over: null, dragPreset: null, pickPreset: null, dragClass: null, peers: [], saving: false, saveError: '',
      ...data };
    this.dirty = new Set();
  }
  // Every change to a persisted key is saved (debounced) and sent to the other person live.
  setState(upd, cb) {
    const prev = this.state;
    super.setState(upd, () => {
      for (const k of PERSIST) if (this.state[k] !== prev[k] && !this.applyingRemote) this.dirty.add(k);
      if (this.dirty.size) this.scheduleSave();
      if (cb) cb();
    });
  }
  scheduleSave() {
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => this.flush(), 350);
  }
  async flush() {
    if (!this.dirty.size) return;
    const patch = {}; for (const k of this.dirty) patch[k] = this.state[k];
    this.dirty.clear();
    super.setState({ saving: true });
    try { await api.patchPlanner(this.props.studentId, patch); super.setState({ saving: false, saveError: '' }); }
    catch (e) { Object.keys(patch).forEach(k => this.dirty.add(k)); super.setState({ saving: false, saveError: e.message || '저장 실패' }); this.saveT = setTimeout(() => this.flush(), 3000); }
  }
  render() {
    const st = this.state; const d = parse(st.date);
    return (<>
      {super.render()}
    </>);
  }
  componentDidMount() {
    this.onDocClick = e => { if (this.state.openTask != null && !(e.target.closest && e.target.closest('[data-task]'))) super.setState({ openTask: null, moveTaskId: null, delTask: null }); };
    this.onDocClick2 = e => { if (this.state.rtPop && !(e.target.closest && e.target.closest('[data-rtpop],[data-rtbtn]'))) super.setState({ rtPop: null }); };
    this.onScroll = () => { if (this.state.rtPop) super.setState({ rtPop: null }); };
    document.addEventListener('click', this.onDocClick2); window.addEventListener('scroll', this.onScroll, true);
    document.addEventListener('click', this.onDocClick);
    this.unsub = api.subscribePlanner(this.props.studentId, this.props.me,
      remote => {
        const upd = {}; for (const k of PERSIST) if (k in remote && !this.dirty.has(k)) upd[k] = remote[k];
        this.applyingRemote = true; super.setState(upd, () => { this.applyingRemote = false; });
      },
      peers => super.setState({ peers }));
    this.loadHw(); this.unsubHw = api.subscribeHomework(this.props.studentId, () => this.loadHw());
    this.onUnload = () => { if (this.dirty.size) this.flush(); };
    window.addEventListener('beforeunload', this.onUnload);
    // 같은 플래너를 연 다른 탭에서 멈추면 여기서도 멈춤 (기록은 그 탭이 함)
    this.onStore = e => { if (e.key === this.timerKey() && !e.newValue && this.timer) { clearInterval(this.iv); this.timer = null; this.setState({ running: false, paused: false, timerS: null, sec: 0 }); } };
    window.addEventListener('storage', this.onStore);
    try { const t = JSON.parse(localStorage.getItem(this.timerKey()) || 'null'); if (t && SUBJ[t.s] && (t.start > 0 || t.acc > 0)) this.runTimer({ start: t.start || null, s: t.s, seen: t.seen || t.start, saved: 0, acc: t.acc || 0 }); } catch (e) {}
  }
  componentWillUnmount() { if (this.unsubHw) this.unsubHw(); this.gone = true; window.removeEventListener('storage', this.onStore); document.removeEventListener('click', this.onDocClick); document.removeEventListener('click', this.onDocClick2); window.removeEventListener('scroll', this.onScroll, true); clearInterval(this.iv); if (this.ro) this.ro.disconnect(); if (this.unsub) this.unsub(); window.removeEventListener('beforeunload', this.onUnload); clearTimeout(this.saveT); this.flush(); }
  // 과제는 플래너 기록과 따로 저장되고, 마감일 칸에 할 일처럼 보여 주기만 함 (옮기기·고치기·지우기 없음)
  async loadHw() {
    try { const hw = await api.homeworkMine(this.props.studentId); if (!this.gone) super.setState({ hw, hwErr: '' }); }
    catch (e) { if (!this.gone) super.setState({ hwErr: '과제를 불러오지 못했어요. 잠시 후 새로고침해 주세요.' }); }
  }
  openHw(id) { this.setState({ tab: 'hw', hwSel: id, newText: '', newMin: 0, openTask: null }); window.scrollTo({ top: 0 }); }
  hwRow(t) { const open = e => { e.stopPropagation(); this.openHw(t.hw); };
    return { hw: true, over: e => e.preventDefault(), drop: undefined, op: 1, dropLine: '0', editing: false, weekly: false, rtCount: '', open: false, drag: 'false', cursor: 'pointer', pick: open, toggle: open, startEdit: open }; }
  setChartEl(el) {
    if (this.ro) { this.ro.disconnect(); this.ro = null; }
    if (this.wheelEl) { this.wheelEl.removeEventListener('wheel', this.wheelFn); this.wheelEl = null; }
    if (!el) return;
    const plot = el.querySelector('[data-plot]');
    if (plot) { this.wheelFn = this.wheelFn || (e => this.onChartWheel(e)); plot.addEventListener('wheel', this.wheelFn, { passive: false }); this.wheelEl = plot; }
    const measure = () => { const w = Math.round(el.clientWidth); if (w && w !== this.state.cw) this.setState({ cw: w }); };
    if (window.ResizeObserver) { this.ro = new ResizeObserver(measure); this.ro.observe(el); }
    setTimeout(measure, 0);
  }
  // 시험 날짜("M.D")를 연속된 날짜 번호로: 연도는 t.y, 없으면 기록한 시점(id)으로 추정
  testDay(t) {
    const [m, d] = String(t.date).split('.').map(Number);
    let y = t.y;
    if (!y) { const c = new Date(typeof t.id === 'number' && t.id > 1e12 ? t.id : Date.now()); y = c.getFullYear(); if ((m || 1) > c.getMonth() + 2) y -= 1; }
    return Math.round(Date.UTC(y, (m || 1) - 1, d || 1) / 864e5);
  }
  clampView(v) {
    const g = this.cg; if (!g) return v;
    const span = Math.min(1100, Math.max(14, v.span));
    const end = Math.min(g.maxEnd, Math.max(g.minDay + Math.min(span, 30), v.end));
    return { span, end };
  }
  setView(v) { super.setState({ cv: this.clampView(v) }); }
  zoomAt(f, frac) { const g = this.cg; if (!g) return; const a = g.start + frac * g.span; const span = Math.min(1100, Math.max(14, g.span * f)); this.setView({ span, end: a - frac * span + span }); }
  onChartWheel(e) {
    const g = this.cg; if (!g) return; e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect(); const frac = Math.min(1, Math.max(0, (e.clientX - rect.left - g.L) / g.pw));
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.setView({ span: g.span, end: g.end + e.deltaX * g.span / g.pw });
    else this.zoomAt(Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), frac);
  }
  chartPointer(type, e) {
    const g = this.cg; if (!g) return; const P = this.ptrs || (this.ptrs = new Map());
    if (type === 'down') { if (e.pointerType === 'mouse' && e.button !== 0) return; e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); P.set(e.pointerId, e.clientX); this.dragBase = { span: g.span, end: g.end, xs: [...P.values()], rectL: e.currentTarget.getBoundingClientRect().left }; return; }
    if (!P.has(e.pointerId)) return;
    if (type === 'up') { P.delete(e.pointerId); const b = this.dragBase; if (b) this.dragBase = { span: g.span, end: g.end, xs: [...P.values()], rectL: b.rectL }; super.setState({ dragging: false }); return; }
    P.set(e.pointerId, e.clientX); const b = this.dragBase; if (!b) return; const xs = [...P.values()];
    if (xs.length >= 2 && b.xs.length >= 2) {
      const d0 = Math.abs(b.xs[0] - b.xs[1]) || 1, d1 = Math.abs(xs[0] - xs[1]) || 1; const span = b.span * d0 / d1;
      const c0 = ((b.xs[0] + b.xs[1]) / 2 - b.rectL - g.L) / g.pw, c1 = ((xs[0] + xs[1]) / 2 - b.rectL - g.L) / g.pw;
      const a = b.end - b.span + c0 * b.span; this.setView({ span, end: a - c1 * span + span });
    } else if (b.xs.length === 1) {
      const dx = xs[0] - b.xs[0]; if (Math.abs(dx) > 2 && !this.state.dragging) super.setState({ dragging: true });
      this.setView({ span: b.span, end: b.end - dx * b.span / g.pw });
    }
  }
  scoreVals() {
    const st = this.state; const TYPES = ['학교 시험', '모의고사', '학원 테스트', '교재·자체', '기타'];
    const list = st.tests.filter(t => st.typeFilter === '전체' || t.type === st.typeFilter).map(t => ({ t, day: this.testDay(t) })).sort((a, b) => a.day - b.day || a.t.id - b.t.id);
    const LC = { kor: '#E8798A', math: '#4F8FE0', eng: '#3BAE74', sci: '#9277E0', soc: '#D9A321', etc: '#E08E4F' };
    const W = Math.max(320, st.cw || 860), L = 40, R = 12, TOP = 10, BOT = 270, YMIN = 40, pw = W - L - R;
    const dayN = (y, m, d) => Math.round(Date.UTC(y, m, d) / 864e5);
    const T0 = dayN(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
    const monthEnd = dayN(NOW.getFullYear(), NOW.getMonth() + 1, 1);
    const allDays = st.tests.map(t => this.testDay(t));
    const minDay = Math.min(T0 - 365, ...allDays), maxEnd = Math.max(monthEnd, ...allDays.map(d => d + 15)) + 1;
    const defView = { span: 365, end: monthEnd };
    this.cg = { minDay, maxEnd, L, pw };
    const view = this.clampView(st.cv || defView);
    const start = view.end - view.span;
    Object.assign(this.cg, { start, span: view.span, end: view.end });
    const xOfDay = d => L + (d - start) / view.span * pw;
    const yOf = p => BOT - (Math.max(YMIN, p) - YMIN) / (100 - YMIN) * (BOT - TOP);
    const segs = [], dots = [], legend = [];
    // 과목별 색으로 점을 찍고, 점끼리 잇는 대신 과목마다 추세선(최소제곱 직선) 하나
    const pctOf = t => t.score / t.max * 100;
    const trend = xs => {  // xs: [{day, p}] → { a, b } (p = a + b*day), 날짜가 2개 이상 다를 때만
      if (xs.length < 2 || new Set(xs.map(q => q.day)).size < 2) return null;
      const n = xs.length, mx = xs.reduce((s, q) => s + q.day, 0) / n, my = xs.reduce((s, q) => s + q.p, 0) / n;
      let sxy = 0, sxx = 0; xs.forEach(q => { sxy += (q.day - mx) * (q.p - my); sxx += (q.day - mx) ** 2; });
      const b = sxy / sxx; return { a: my - b * mx, b };
    };
    // 같은 날 시험이 여러 개면 옆으로 살짝 벌려 겹치지 않게
    const sameDay = {}; list.forEach(x => { (sameDay[x.day] = sameDay[x.day] || []).push(x); });
    const offX = new Map(); Object.values(sameDay).forEach(g => g.forEach((x, i) => offX.set(x, (i - (g.length - 1) / 2) * 9)));
    Object.keys(SUBJ).forEach(k => {
      const ts = list.filter(x => x.t.s === k); if (!ts.length) return;
      const on = !st.focusSubj || st.focusSubj === k; const op = on ? 1 : 0.15; const big = st.focusSubj === k;
      const tr = trend(ts.map(x => ({ day: x.day, p: pctOf(x.t) })));
      if (tr) {
        const d0 = ts[0].day, d1 = ts[ts.length - 1].day;
        const ax = xOfDay(d0), ay = yOf(tr.a + tr.b * d0), bx = xOfDay(d1), by = yOf(tr.a + tr.b * d1);
        const dx = bx - ax, dy = by - ay; const h = big ? 2.5 : 2;
        segs.push({ x: ax, y: ay, w: Math.sqrt(dx * dx + dy * dy), h, mt: -h / 2, a: Math.atan2(dy, dx) * 180 / Math.PI, c: LC[k], op: op * 0.6 });
      }
      ts.forEach(x => { const X = xOfDay(x.day) + offX.get(x); if (X < L - 10 || X > W + 10) return; const r = big ? 12 : 10;
        dots.push({ x: X, y: yOf(pctOf(x.t)), r, m: -r / 2, c: LC[k], op, look: `border-radius: 999px; background: ${LC[k]}; border: 2px solid #fff`,
          tip: SUBJ[k].name + ' · ' + x.t.name + ' ' + x.t.score + '/' + x.t.max + ' (' + x.t.date + ')' }); });
      let delta = '', deltaColor = '#59616B';
      if (tr) { const m = Math.round(tr.b * 30 * 10) / 10; delta = Math.abs(m) < 0.5 ? '유지' : (m > 0 ? '▲' + Math.abs(m) : '▼' + Math.abs(m)); deltaColor = Math.abs(m) < 0.5 ? '#59616B' : m > 0 ? '#1F5FBF' : '#D6304A'; }
      legend.push({ name: SUBJ[k].name, count: ts.length + '회', last: Math.round(pctOf(ts[ts.length - 1].t)), delta, deltaColor, c: LC[k], op: on ? 1 : 0.45,
        bg: big ? '#F5F6F8' : 'transparent', pick: () => this.setState({ focusSubj: this.state.focusSubj === k ? null : k }) });
    });
    const shapeKey = segs.length ? [{ l: '점선은 과목별 추세선이에요 · 시험 종류와 상관없이 전체 흐름을 보여 줘요', c: '' }] : [];
    const grid = [40, 50, 60, 70, 80, 90, 100].map(v => ({ v, y: yOf(v), ty: yOf(v) - 7, style: v === 40 ? 'solid' : 'dashed' }));
    // 눈금: 넓게 보면 월, 좁게 보면 주
    const sd = new Date(start * 864e5), cols = [], xs = [];
    const pxPerMonth = pw / view.span * 30.4; const step = pxPerMonth >= 34 ? 1 : pxPerMonth >= 17 ? 2 : pxPerMonth >= 11 ? 3 : 6;
    for (let y = sd.getUTCFullYear(), m = sd.getUTCMonth(), i = 0; i < 60; i++, m++) {
      const d1 = dayN(y, m, 1); if (d1 > view.end) break; const mm = ((m % 12) + 12) % 12, yy = y + Math.floor(m / 12);
      cols.push({ x: xOfDay(d1) });
      if (view.span <= 75) { [1, 8, 15, 22].forEach(dd => { const x = xOfDay(dayN(y, m, dd)); if (x >= L && x <= W - 4) xs.push({ l: (mm + 1) + '.' + dd, sub: dd === 1 && mm === 0 ? String(yy) : '', yy, x }); }); }
      else if (mm % step === 0) { const x = xOfDay(dayN(y, m, 16)); if (x >= L && x <= W - 4) xs.push({ l: (mm + 1) + '월', sub: mm === 0 ? String(yy) : '', yy, x }); }
    }
    if (xs.length && !xs.some(x => x.sub)) xs[0].sub = String(xs[0].yy);
    const fmt = d => { const x = new Date(d * 864e5); return x.getUTCFullYear() + '.' + (x.getUTCMonth() + 1); };
    const isDef = !st.cv || (Math.abs(view.end - defView.end) < 1 && Math.abs(view.span - defView.span) < 1);
    const chart = { grid, xs, segs, dots, cols, shapeKey, range: fmt(start) + ' – ' + fmt(view.end - 1), isDef, cursor: st.dragging ? 'grabbing' : 'grab',
      zoomIn: () => this.zoomAt(0.7, 0.5), zoomOut: () => this.zoomAt(1 / 0.7, 0.5),
      prev: () => this.setView({ span: view.span, end: view.end - view.span / 2 }), next: () => this.setView({ span: view.span, end: view.end + view.span / 2 }),
      reset: () => super.setState({ cv: null }),
      onPointerDown: e => this.chartPointer('down', e), onPointerMove: e => this.chartPointer('move', e), onPointerUp: e => this.chartPointer('up', e), onPointerCancel: e => this.chartPointer('up', e) };
    const nt = st.nt; const setN = (f, v) => this.setState({ nt: { ...this.state.nt, [f]: v } });
    return {
      chart, legend, chartRef: this.chartRefFn || (this.chartRefFn = el => this.setChartEl(el)),
      typeFilters: ['전체', ...TYPES].map(l => ({ l, bg: st.typeFilter === l ? '#1F2328' : 'transparent', fg: st.typeFilter === l ? '#fff' : '#1F2328', pick: () => this.setState({ typeFilter: l }) })),
      testRows: list.slice().reverse().map(({ t }) => ({ date: t.date, subj: SUBJ[t.s].name, color: SUBJ[t.s].color, name: t.name, type: t.type, score: t.score, max: t.max, grade: t.grade ? t.grade + '등급' : '',
        remove: () => this.setState({ tests: this.state.tests.filter(x => x.id !== t.id) }) })),
      testAdded: !!st.testAdded, testCount: list.length, histOpen: !!st.histOpen, histLabel: st.histOpen ? '접기 ▴' : '펼치기 ▾',
      toggleHist: () => super.setState({ histOpen: !this.state.histOpen }),
      subjOpts: Object.keys(SUBJ).map(k => ({ v: k, l: SUBJ[k].name })), typeOpts: TYPES,
      nt: { ...nt, onDate: e => setN('date', e.target.value), onSubj: e => setN('subj', e.target.value), onName: e => setN('name', e.target.value),
        onType: e => setN('type', e.target.value), onScore: e => setN('score', e.target.value), onMax: e => setN('max', e.target.value), onGrade: e => setN('grade', e.target.value) },
      addTest: () => { const sc = parseFloat(nt.score), mx = parseFloat(nt.max); if (!nt.name.trim() || isNaN(sc) || !(mx > 0)) return;
        this.setState({ tests: [...st.tests, { id: Date.now(), date: nt.date || ((NOW.getMonth() + 1) + '.' + NOW.getDate()), y: (() => { const m = parseInt(nt.date, 10) || NOW.getMonth() + 1; return NOW.getFullYear() - (m > NOW.getMonth() + 2 ? 1 : 0); })(), s: nt.subj, name: nt.name.trim(), type: nt.type, score: sc, max: mx, grade: nt.grade.trim() }],
          nt: { ...nt, name: '', score: '', grade: '' } });
        clearTimeout(this.addedT); super.setState({ testAdded: true }); this.addedT = setTimeout(() => super.setState({ testAdded: false }), 2500); }
    };
  }
  editVals(t) {
    const st = this.state; const editing = st.editId === t.id;
    const commit = () => { const v = (this.state.editText || '').trim(); const id = this.state.editId; super.setState({ editId: null });
      if (v && id != null) this.setState({ tasks: this.state.tasks.map(x => x.id === id ? { ...x, text: v } : x) }); };
    return { editing, editText: editing ? st.editText : '', startEdit: () => super.setState({ editId: t.id, editText: t.text }),
      onEdit: e => super.setState({ editText: e.target.value }), commitEdit: commit,
      editKey: e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } else if (e.key === 'Escape') super.setState({ editId: null }); } };
  }
  // 워크북 '내 일정 정리하기'에서 매주 고정한 할 일
  bookHref() { return HAS_BOOK ? '#/workbook' + (this.props.studentId === this.props.me.id ? '' : '/' + this.props.studentId) : ''; }
  weekly(t) {
    if (!t.wb || !t.wb.fx) return { weekly: false };
    return { weekly: true, openWeekly: HAS_BOOK ? e => { e.stopPropagation(); location.hash = this.bookHref() + '/h9-3.' + t.wb.r; } : null };
  }
  // 워크북 '나만의 공부 루틴'에서 넣은 하루 한 줄. 누르면 옆에 상세 창(루틴마다 완료)
  routine(t) {
    const rt = t.wb && t.wb.rt; if (!rt) return { rtCount: '' };
    return { rtCount: rt.filter(r => r.f).length + '/' + rt.length,
      pickRt: e => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); const open = this.state.rtPop && this.state.rtPop.id === t.id;
        super.setState({ openTask: null, rtPop: open ? null : { id: t.id, x: r.left, y: r.top, w: r.width, h: r.height } }); } };
  }
  flipRoutine(id, i) {
    this.setState({ tasks: this.state.tasks.map(x => { if (x.id !== id || !x.wb || !x.wb.rt) return x; const rt = x.wb.rt.map((r, j) => (j === i ? { ...r, f: !r.f } : r)); return { ...x, done: rt.every(r => r.f), wb: { ...x.wb, rt } }; }) });
  }
  rtPopVals() {
    const p = this.state.rtPop; if (!p) return null; const t = this.state.tasks.find(x => x.id === p.id); if (!t || !t.wb || !t.wb.rt) return null;
    const W = 248, vw = window.innerWidth, left = p.x + p.w + 8 + W > vw - 8 ? Math.max(8, p.x - W - 8) : p.x + p.w + 8, d = parse(t.date);
    return { left: left + 'px', top: Math.max(8, Math.min(p.y, window.innerHeight - 260)) + 'px', title: t.text, sub: (d.getMonth() + 1) + '.' + d.getDate() + ' · ' + ((t.wb.n || 0) + 1) + '일째',
      items: t.wb.rt.map((r, i) => ({ t: r.t, c: r.c || '#1F2328', f: !!r.f, flip: e => { e.stopPropagation(); this.flipRoutine(t.id, i); } })),
      openBook: HAS_BOOK ? e => { e.stopPropagation(); super.setState({ rtPop: null }); location.hash = this.bookHref() + '/' + String(t.wb.k || 'sp9-1').split('.')[0] + '~p3'; } : null };
  }
  removeTask(id) { this.setState({ tasks: this.state.tasks.filter(x => x.id !== id) }); }
  isClassDay(k) {
    const st = this.state; const mv = st.classMoves;
    if (Object.values(mv).includes(k)) return true;
    if (k in mv) return false;
    return st.classDays.includes(parse(k).getDay());
  }
  moveClass(to) {
    const from = this.state.dragClass; if (!from || from === to) { this.setState({ dragClass: null, over: null }); return; }
    const mv = { ...this.state.classMoves };
    const origin = Object.keys(mv).find(o => mv[o] === from) || from;
    if (origin === to) delete mv[origin]; else mv[origin] = to;
    this.setState({ classMoves: mv, dragClass: null, over: null });
  }
  addPreset(p, dates) {
    let id = Date.now();
    const add = dates.map(date => ({ id: id++, date, s: p.s, text: p.text, min: p.min, done: false }));
    this.setState({ tasks: [...this.state.tasks, ...add], dragPreset: null, over: null });
  }
  moveTask(id, date, beforeId) {
    if (this.state.dragClass) { this.moveClass(date); return; }
    if (this.state.dragPreset != null) { const p = this.state.presets.find(x => x.id === this.state.dragPreset); if (p) this.addPreset(p, [date]); return; }
    if (id == null || id === beforeId) return;
    const all = this.state.tasks; const t = all.find(x => x.id === id); if (!t) return;
    const rest = all.filter(x => x.id !== id); const moved = { ...t, date };
    let i = beforeId != null ? rest.findIndex(x => x.id === beforeId) : -1;
    if (i < 0) { let last = -1; rest.forEach((x, j) => { if (x.date === date) last = j; }); i = last + 1 || rest.length; }
    rest.splice(i, 0, moved);
    this.setState({ tasks: rest, dragId: null, over: null });
  }
  dragHandlers(t) {
    return {
      dragStart: e => { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(t.id)); } catch (_) {} this.setState({ dragId: t.id }); },
      dragEnd: () => this.setState({ dragId: null, over: null }),
      over: e => { e.preventDefault(); e.stopPropagation(); if (this.state.over !== 't' + t.id) this.setState({ over: 't' + t.id }); },
      drop: e => { e.preventDefault(); e.stopPropagation(); this.moveTask(this.state.dragId, t.date, t.id); },
      dropLine: this.state.dragId != null && this.state.over === 't' + t.id && this.state.dragId !== t.id ? '2px solid #1F2328' : '0',
      op: this.state.dragId === t.id ? 0.4 : 1,
      remove: () => this.removeTask(t.id)
    };
  }
  toggleTask(id) { this.setState({ tasks: this.state.tasks.map(x => x.id === id ? { ...x, done: !x.done } : x) }); }
  nudgeInput() {
    clearTimeout(this.nudgeT); super.setState({ nudge: true });
    const el = document.getElementById('newtask'); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    this.nudgeT = setTimeout(() => super.setState({ nudge: false }), 1600);
  }
  addTo(k) {
    const t = this.state.newText.trim(); if (!t) { this.nudgeInput(); return; }
    this.setState({ tasks: [...this.state.tasks, { id: Date.now(), date: k, s: this.state.sel, text: t, min: this.state.newMin, done: false }] });
  }
  // 타이머: 시작 시각을 이 기기에 저장해 새로고침·창 닫기에도 이어지고, 실제 공부한 시간대의 칸에 기록
  timerKey() { return 'g9.timer.' + this.props.studentId; }
  saveTimer(t) { try { t ? localStorage.setItem(this.timerKey(), JSON.stringify(t)) : localStorage.removeItem(this.timerKey()); } catch (e) {} }
  // 일시정지: 그때까지 공부한 구간을 기록하고 시간은 이어서 셈. 정지(■)를 눌러야 0으로 돌아감
  runTimer(t) {
    this.timer = t; clearInterval(this.iv);
    if (!t.start) { this.setState({ running: false, paused: true, timerS: t.s, sec: Math.floor(t.acc || 0) }); return; }
    this.iv = setInterval(() => this.tickTimer(), 1000);
    this.tickTimer();
  }
  storeTimer(t) { this.saveTimer({ start: t.start, s: t.s, seen: t.seen, acc: t.acc || 0 }); }
  tickTimer() {
    const t = this.timer; if (!t || !t.start) return;
    const now = Date.now();
    // 3시간 넘게 화면이 꺼져 있었으면 끄는 걸 잊었을 수 있어 물어봄
    if (now - t.seen > 3 * 3600e3) {
      clearInterval(this.iv);
      const h = Math.floor((now - t.start) / 3600e3);
      const all = window.confirm('타이머가 ' + h + '시간 넘게 켜져 있었어요.\n\n확인: 지금까지 전부 공부 시간으로 기록\n취소: 마지막으로 화면을 본 때까지만 기록');
      this.stopTimer(all ? now : t.seen); return;
    }
    t.seen = now;
    if (now - t.saved >= 10000) { t.saved = now; this.storeTimer(t); }
    this.setState({ running: true, paused: false, timerS: t.s, sec: Math.max(0, Math.floor((t.acc || 0) + (now - t.start) / 1000)) });
  }
  // 한 구간 기록: 타임테이블 10분 칸 + 분 단위 타이머 기록 (1분 미만은 기록 안 함)
  recordSeg(start, end, s, extra) {
    if (!(end - start >= 60e3)) return extra || {};
    const d = new Date(start); if (d.getHours() < 6) d.setDate(d.getDate() - 1);
    const log = { id: start, date: key(d), s, start, end, sec: Math.round((end - start) / 1000) };
    return { ...(extra || {}), cells: addTimerCells(this.state.cells, start, end, s), timeLog: [...(this.state.timeLog || []), log] };
  }
  stopTimer(end) {
    const t = this.timer; clearInterval(this.iv); this.timer = null; this.saveTimer(null);
    if (!t) return;
    this.setState(this.recordSeg(t.start, t.start ? end : 0, t.s, { running: false, paused: false, timerS: null, sec: 0 }));
  }
  pauseTimer() {
    const t = this.timer; if (!t || !t.start) return;
    const now = Date.now(); clearInterval(this.iv);
    const patch = this.recordSeg(t.start, now, t.s, { running: false, paused: true });
    t.acc = (t.acc || 0) + (now - t.start) / 1000; t.start = null; t.seen = now; this.storeTimer(t);
    this.setState({ ...patch, sec: Math.floor(t.acc) });
  }
  toggleTimer() {
    const now = Date.now();
    if (this.timer && this.timer.start) { this.pauseTimer(); return; }
    if (this.timer) { const t = this.timer; t.start = now; t.seen = now; t.saved = now; this.storeTimer(t); this.runTimer(t); return; }
    const t = { start: now, s: this.state.sel, seen: now, saved: now, acc: 0 };
    this.storeTimer(t); this.runTimer(t);
  }
  renderVals() {
    const st = this.state;
    const EVENTS = st.events;
    const hws = (st.hw || []).map(h => ({ id: 'hw' + h.id, hw: h.id, date: h.due, s: h.subject, text: h.title, min: 0, done: h.status === 'sent' || h.status === 'ok' }));
    const of = k => [...st.tasks, ...hws].filter(t => t.date === k);
    const hwOpen = (st.hw || []).filter(h => h.status === 'todo' || h.status === 'redo').length;
    const studyMin = k => Object.keys(st.cells[k] || {}).length * 10;
    const hm = m => Math.floor(m / 60) + 'H ' + pad(m % 60) + 'M';
    const open = k => () => this.setState(st.tab === 'day' ? { date: k } : { tab: 'day', date: k, newText: '', newMin: 0 });
    const tabs = [['week', '주간'], ['day', '일간'], ['month', '월간'], ['stats', '연간']].map(([k, l]) => ({ label: l,
      bg: st.tab === k ? '#1F2328' : 'transparent', fg: st.tab === k ? '#fff' : '#1F2328', pick: () => this.setState(k === this.state.tab ? { tab: k } : { tab: k, newText: '', newMin: 0 }) }));
    const palette = Object.keys(SUBJ).map(k => ({ name: SUBJ[k].name, color: SUBJ[k].color, ring: st.sel === k ? '#1F2328' : '#E3E6EA', pick: () => this.setState({ sel: k }) }));
    const close = () => super.setState({ openTask: null, moveTaskId: null, delTask: null });
    const mini = t => { if (t.hw) return { subj: SUBJ[t.s].ab, subjName: SUBJ[t.s].name, color: SUBJ[t.s].color, text: t.text, done: t.done, ...this.hwRow(t) }; const open = st.openTask === t.id; const ev = this.editVals(t);
      const ro = this.routine(t);
      return { ...this.dragHandlers(t), ...ev, ...this.weekly(t), ...ro, subj: SUBJ[t.s].ab, subjName: SUBJ[t.s].name, color: SUBJ[t.s].color, text: t.text, done: !!t.done, open,
        pick: ro.pickRt || (e => { e.stopPropagation(); if (ev.editing) return; super.setState({ openTask: open ? null : t.id, moveTaskId: null, delTask: null, editId: null }); }),
        toggle: e => { e.stopPropagation(); this.toggleTask(t.id); close(); },
        edit: e => { e.stopPropagation(); super.setState({ delTask: null }); ev.startEdit(); },
        commitEdit: () => { ev.commitEdit(); close(); },
        editKey: e => { ev.editKey(e); if (e.key === 'Enter' || e.key === 'Escape') close(); },
        delArmed: st.delTask === t.id,
        del: e => { e.stopPropagation(); if (st.delTask === t.id) { this.removeTask(t.id); close(); } else super.setState({ delTask: t.id }); } }; };

    const mon = monday(st.date);
    const wk = [0,1,2,3,4,5,6].map(i => shift(mon, i)); this._wk = wk;
    const wkTasks = wk.flatMap(of);
    const weekDays = wk.map((k, i) => { const d = parse(k); const ts = of(k); const dn = ts.filter(t => t.done).length;
      return { n: d.getMonth() + 1 + '.' + d.getDate(), dow: DOW[d.getDay()], ev: EVENTS[k] || '',
        nc: d.getDay() === 0 || EVENTS[k] === '성탄절' ? '#D6304A' : d.getDay() === 6 ? '#1F5FBF' : '#1F2328',
        bg: k === TODAY ? '#F4F5F7' : 'transparent', line: i === 6 ? '0' : '1px solid #D5D8DD',
        tasks: ts.map(mini), open: open(k), isClass: this.isClassDay(k), emo: (st.emotions || []).filter(r => r.date === k).flatMap(r => r.cards).map(n => ({ c: emoCard(n).cat.c, t: emoCard(n).ko })),
        classDragStart: e => { e.stopPropagation(); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'class'); } catch (_) {} this.setState({ dragClass: k }); },
        classDragEnd: () => this.setState({ dragClass: null, over: null }),
        over: e => { e.preventDefault(); if (st.over !== k) this.setState({ over: k }); },
        drop: e => { e.preventDefault(); this.moveTask(st.dragId, k, null); },
        outline: (st.dragId != null || st.dragPreset != null || st.dragClass) && st.over === k ? '2px dashed #1F2328' : '0', add: () => this.addTo(k), addLabel: k + ' 에 추가',
        doneTxt: ts.length ? dn + '/' + ts.length : '', study: studyMin(k) ? hm(studyMin(k)) : '' }; });
    const ms = parse(mon), me = parse(wk[6]);
    const weekNo = Math.ceil((parse(wk[3]).getDate() + ((new Date(parse(wk[3]).getFullYear(), parse(wk[3]).getMonth(), 1).getDay() + 6) % 7)) / 7);

    const dTasks = of(st.date); const dDone = dTasks.filter(t => t.done).length;
    const dayTasks = dTasks.map((t, i) => ({ ...this.dragHandlers(t), ...this.editVals(t), ...this.weekly(t), ...this.routine(t), real: true, drag: 'true', cursor: 'grab', subjCol: i > 0 && dTasks[i - 1].s === t.s ? '' : SUBJ[t.s].ab, text: t.text, min: t.min ? t.min + '분' : '',
      hl: t.done ? SUBJ[t.s].color : 'transparent', box: t.done ? '#1F2328' : '#fff', mark: t.done ? '✓' : '', toggle: t.wb && t.wb.rt ? this.routine(t).pickRt : () => this.toggleTask(t.id), ...(t.hw ? this.hwRow(t) : {}) }));
    const dayBlanks = []; while (dayTasks.length + dayBlanks.length < 9) dayBlanks.push({ real: false, drag: 'false', cursor: 'default', dropLine: '0', op: 1, subjCol: '', text: '', min: '', hl: 'transparent', over: e => e.preventDefault(), drop: e => { e.preventDefault(); this.moveTask(st.dragId, st.date, null); } });
    const cells = st.cells[st.date] || {};
    const rows = HOURS.concat([2, 3, 4, 5].filter(h => Object.keys(cells).some(ck => ck.startsWith(h + '-')))).map(h => ({ h: pad(h), cells: [0,1,2,3,4,5].map(i => { const ck = h + '-' + i; const s = cells[ck];
      return { bg: s ? SUBJ[s].color : 'transparent', label: h + '시 ' + (i * 10) + '분', line: i === 2 ? '1px solid #C9CED5' : i === 5 ? '0' : '1px dotted #E3E6EA',
        toggle: () => { const c = { ...(this.state.cells[this.state.date] || {}) }; if (c[ck]) delete c[ck]; else c[ck] = this.state.sel; this.setState({ cells: { ...this.state.cells, [this.state.date]: c } }); } }; }) }));
    const dd = parse(st.date); const mins = studyMin(st.date); const plan = dTasks.reduce((a, t) => a + t.min, 0);
    const ddays = Object.keys(EVENTS).filter(k => k >= st.date && st.ddSet[k] && EVENTS[k]).sort().slice(0, 3).map(k => { const n = Math.round((parse(k) - dd) / 86400000); return { n: n === 0 ? 'D-DAY' : 'D-' + n, name: EVENTS[k] }; });

    const mBase = new Date(NOW.getFullYear(), NOW.getMonth() + (st.monthOff || 0), 1); const my = mBase.getFullYear(), mm = mBase.getMonth();
    const lastDay = new Date(my, mm + 1, 0).getDate();
    const first = mBase; const days = [];
    for (let i = 0; i < first.getDay(); i++) days.push({ isClass: false, n: '', ratio: '', ev: '', subs: [], bg: 'transparent', nc: '#1F2328', open: () => {} });
    let moT = 0, moD = 0;
    for (let d = 1; d <= lastDay; d++) { const k = my + '-' + pad(mm + 1) + '-' + pad(d); const ts = of(k); const dn = ts.filter(t => t.done).length; moT += ts.length; moD += dn;
      const cnt = {}; ts.forEach(t => { cnt[t.s] = (cnt[t.s] || 0) + 1; });
      const dow = parse(k).getDay();
      days.push({ isClass: this.isClassDay(k), n: d, ratio: ts.length ? dn + '/' + ts.length : '', ev: EVENTS[k] || '', open: open(k),
        subs: Object.keys(cnt).map(s => ({ t: SUBJ[s].ab + (cnt[s] > 1 ? cnt[s] : ''), color: SUBJ[s].color })),
        bg: k === TODAY ? '#F4F5F7' : 'transparent', nc: dow === 0 || EVENTS[k] === '성탄절' ? '#D6304A' : dow === 6 ? '#1F5FBF' : '#1F2328' }); }
    const sy = st.statsYear || NOW.getFullYear();
    const cellDays = Object.keys(st.cells).filter(k => Object.keys(st.cells[k] || {}).length);
    const minOfMonth = (y, m) => cellDays.filter(k => k.startsWith(y + '-' + pad(m + 1))).reduce((a, k) => a + studyMin(k), 0);
    const tasksOfMonth = (y, m) => st.tasks.filter(t => t.date.startsWith(y + '-' + pad(m + 1)));
    const rateOf = ts => ts.length ? Math.round(ts.filter(t => t.done).length / ts.length * 100) : null;
    const monthMins = Array.from({ length: 12 }, (_, i) => minOfMonth(sy, i));
    const monthRates = Array.from({ length: 12 }, (_, i) => rateOf(tasksOfMonth(sy, i)));
    const yearTasks = st.tasks.filter(t => t.date.startsWith(sy + '-'));
    const yearMin = monthMins.reduce((a, b) => a + b, 0);
    const yearRate = rateOf(yearTasks);
    const curMonthRate = rateOf(tasksOfMonth(NOW.getFullYear(), NOW.getMonth()));
    const isCur = sy === NOW.getFullYear();
    const yearEmpty = !yearTasks.length && !yearMin;
    const allDates = [...cellDays, ...st.tasks.map(t => t.date)].sort();
    const allMin = cellDays.reduce((a, k) => a + studyMin(k), 0);
    const since = allDates[0] ? parse(allDates[0]) : null;
    const allTime = since ? (since.getFullYear() + '.' + (since.getMonth() + 1) + '.' + since.getDate() + '부터 · ' + Math.floor(allMin / 60) + 'H') : '아직 기록 없음';
    const maxMin = Math.max(60, ...monthMins);
    const viewer = this.props.me; const isCoach = viewer.role === 'coach' || viewer.role === 'admin';
    const peerCoach = st.peers.some(x => x.role === 'coach'), peerStudent = st.peers.some(x => x.role === 'student');
    const fb = st.feedback[st.date] || '';
    return {
      rtPop: this.rtPopVals(),
      ...this.scoreVals(),
      presence: isCoach ? (peerStudent ? '학생과 함께 편집 중' : '') : (peerCoach ? '선생님과 함께 편집 중' : ''),
      saveText: st.saveError ? '저장 안 됨 · 다시 시도 중' : st.saving ? '저장 중…' : '',
      saveColor: st.saveError ? '#D6304A' : '#8A929C',
      isCoach, isStudent: !isCoach, studentName: this.props.student.name, myName: viewer.name,
      backToCoach: () => { location.hash = '#/coach'; }, openReport: () => { location.hash = '#/report/' + this.props.studentId; },
      openWorkbook: HAS_BOOK ? () => { location.hash = this.bookHref(); } : null,
      openMe: () => { location.hash = '#/me'; }, openStartCheck: () => { location.hash = '#/startcheck'; },
      scDone: !!(this.state.startCheck && this.state.startCheck.doneAt),
      scLabel: (this.state.startCheck && this.state.startCheck.doneAt) ? '스타트 체크 결과' : '스타트 체크 하기', signOut: () => api.signOut(),
      fbText: fb, onFb: e => this.setState({ feedback: { ...this.state.feedback, [this.state.date]: e.target.value } }),
      pickScore: () => this.setState({ tab: 'score', newText: '', newMin: 0 }), scoreTabBg: st.tab === 'score' ? '#1F2328' : '#fff', scoreTabFg: st.tab === 'score' ? '#fff' : '#1F2328',
      hasHw: isCoach || !!viewer.coach_id || !!(st.hw && st.hw.length), isHw: st.tab === 'hw', hwOpen, pickHw: () => this.setState({ tab: 'hw', hwSel: null, newText: '', newMin: 0 }), hwTabBg: st.tab === 'hw' ? '#1F2328' : '#fff', hwTabFg: st.tab === 'hw' ? '#fff' : '#1F2328',
      hwTab: { list: st.hw, sel: st.hwSel, setSel: id => super.setState({ hwSel: id }), reload: () => this.loadHw(), readOnly: isCoach, bookHref: this.bookHref(), studentId: this.props.studentId, error: st.hwErr },
      isScore: st.tab === 'score', showInput: st.tab === 'week',
      emo: { records: st.emotions || [], today: TODAY,
        onAdd: r => this.setState({ emotions: [...(this.state.emotions || []), { ...r, by: this.props.me.id }] }),
        onRemove: at => this.setState({ emotions: (this.state.emotions || []).filter(x => x.at !== at) }),
        // 감정카드 창의 '기록 보기' → 연간 탭의 감정 카드 달력으로
        onOpenLog: () => { this.setState({ tab: 'stats', newText: '', newMin: 0 }); setTimeout(() => { const el = document.getElementById('emo-log'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); } },
      bookCalc: { subjects: Object.keys(SUBJ).map(k => ({ k, name: SUBJ[k].name, ab: k === 'etc' ? '기타' : SUBJ[k].ab, color: SUBJ[k].color })), today: TODAY,
        onApply: add => this.setState({ tasks: [...this.state.tasks, ...add] }),
        onUndo: batch => this.setState({ tasks: this.state.tasks.filter(t => t.calc !== batch || t.done) }) },
      tabs, palette, isWeek: st.tab === 'week', isDay: st.tab === 'day', isMonth: st.tab === 'month', isStats: st.tab === 'stats',
      weekTitle: (parse(wk[3]).getMonth() + 1) + '월 ' + weekNo + '주차', weekRange: (ms.getMonth() + 1) + '.' + ms.getDate() + ' – ' + (me.getMonth() + 1) + '.' + me.getDate(),
      prevWeek: () => this.setState({ date: shift(st.date, -7) }), nextWeek: () => this.setState({ date: shift(st.date, 7) }),
      wkTotal: wkTasks.length, wkPct: wkTasks.length ? Math.round(wkTasks.filter(t => t.done).length / wkTasks.length * 100) : 0,
      wkPlan: hm(wkTasks.reduce((a, t) => a + t.min, 0)), weekDays,
      dayIsClass: this.isClassDay(st.date),
      dayTitle: (dd.getMonth() + 1) + '.' + dd.getDate(), dayDow: DOW[dd.getDay()], dayDowColor: dd.getDay() === 0 ? '#D6304A' : dd.getDay() === 6 ? '#1F5FBF' : '#1F2328',
      prevDay: () => this.setState({ date: shift(st.date, -1) }), nextDay: () => this.setState({ date: shift(st.date, 1) }),
      ddays, totalH: pad(Math.floor(mins / 60)), totalM: pad(mins % 60), planH: hm(plan), pct: dTasks.length ? Math.round(dDone / dTasks.length * 100) : 0,
      dayTasks, dayBlanks, rows, addToday: () => this.addTo(st.date),
      dDoneTxt: dTasks.length ? dDone + ' / ' + dTasks.length + ' 완료' : '',
      onDayKey: e => { if (e.key === 'Enter' && !e.nativeEvent?.isComposing && !e.isComposing) { e.preventDefault(); this.addTo(st.date); } },
      selKey: st.sel, onSel: e => this.setState({ sel: e.target.value }),
      subjAb: Object.keys(SUBJ).map(k => ({ v: k, l: SUBJ[k].ab })),
      dayEv: EVENTS[st.date] || '', onDayEv: e => this.setState({ events: { ...this.state.events, [this.state.date]: e.target.value } }),
      dayIsDd: !!st.ddSet[st.date], ddOp: EVENTS[st.date] ? 1 : 0.4,
      toggleDd: () => this.setState({ ddSet: { ...this.state.ddSet, [this.state.date]: !this.state.ddSet[this.state.date] } }),
      noDd: ddays.length === 0,
      week: DOW.map((d, i) => ({ d, c: i === 0 ? '#D6304A' : i === 6 ? '#1F5FBF' : '#1F2328' })), days,
      moTotal: moT, moPct: moT ? Math.round(moD / moT * 100) : 0,
      monthTitle: my + '년 ' + (mm + 1) + '월', prevMonth: () => this.setState({ monthOff: (st.monthOff || 0) - 1 }), nextMonth: () => this.setState({ monthOff: (st.monthOff || 0) + 1 }),
      statsYear: sy, yearEmpty, allTime,
      prevYear: () => this.setState({ statsYear: sy - 1 }), nextYear: () => this.setState({ statsYear: sy + 1 }),
      kpis: isCur ? [{ l: '오늘', v: hm(studyMin(TODAY)) }, { l: '이번 달', v: hm(minOfMonth(NOW.getFullYear(), NOW.getMonth())) }, { l: sy + '년 공부 시간', v: Math.floor(yearMin / 60) + 'H' }, { l: '이번 달 달성률', v: curMonthRate == null ? '-' : curMonthRate + '%' }, { l: sy + '년 계획 달성률', v: yearRate == null ? '-' : yearRate + '%' }]
        : [{ l: sy + '년 공부 시간', v: Math.floor(yearMin / 60) + 'H' }, { l: sy + '년 계획 달성률', v: yearRate == null ? '-' : yearRate + '%' }],
      months: monthMins.map((mn, i) => ({ m: (i + 1) + '월', h: mn ? Math.floor(mn / 60) + 'H' : '', px: Math.round(mn / maxMin * 140), bg: isCur && i === NOW.getMonth() ? '#1F2328' : '#D5D8DD', r: monthRates[i] == null ? '' : monthRates[i] + '%' })),
      selName: SUBJ[st.sel].name,
      clock: pad(Math.floor(st.sec / 3600)) + ':' + pad(Math.floor(st.sec / 60) % 60) + ':' + pad(st.sec % 60),
      timerBg: st.running ? '#1F2328' : st.paused ? '#FFF1C4' : '#fff', timerFg: st.running ? '#fff' : '#1F2328', timerDot: (st.running || st.paused) ? SUBJ[st.timerS || st.sel].color : '#D6304A',
      toggleTimer: () => this.toggleTimer(), stopTimer: () => this.stopTimer(Date.now()), timerName: SUBJ[((st.running || st.paused) && st.timerS) || st.sel].name,
      timerActive: !!(st.running || st.paused), timerIcon: st.running ? '❚❚' : '▶', timerAria: st.running ? '일시정지' : st.paused ? '다시 시작' : '타이머 시작',
      ...(() => { const logs = (st.timeLog || []).filter(g => g.date === st.date).sort((a, b) => a.start - b.start);
        const hm2 = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
        const mk = m => (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60) + '분';
        const tot = Math.floor(logs.reduce((a, g) => a + g.sec, 0) / 60);
        return { timerDayTotal: logs.length ? mk(tot) : '', timerLogs: logs.map(g => ({ color: SUBJ[g.s] ? SUBJ[g.s].color : '#ddd', name: SUBJ[g.s] ? SUBJ[g.s].name : '', range: hm2(g.start) + ' – ' + hm2(g.end), min: mk(Math.floor(g.sec / 60)),
          remove: () => this.setState({ timeLog: (this.state.timeLog || []).filter(x => x.id !== g.id) }) })) }; })(),
      presets: st.presets.map(p => ({ text: p.text, min: p.min ? p.min + '분' : '', color: SUBJ[p.s].color,
        ring: st.pickPreset === p.id ? '#1F2328' : '#E3E6EA', bg: st.pickPreset === p.id ? '#F5F6F8' : '#fff',
        pick: () => this.setState({ pickPreset: st.pickPreset === p.id ? null : p.id }),
        remove: () => this.setState({ presets: this.state.presets.filter(x => x.id !== p.id), pickPreset: this.state.pickPreset === p.id ? null : this.state.pickPreset }),
        dragStart: e => { e.dataTransfer.effectAllowed = 'copy'; try { e.dataTransfer.setData('text/plain', p.text); } catch (_) {} this.setState({ dragPreset: p.id }); },
        dragEnd: () => this.setState({ dragPreset: null, over: null }) })),
      qBtnBg: st.pickPreset ? '#1F2328' : '#fff', qBtnFg: st.pickPreset ? '#fff' : '#8A929C',
      fillWeekdays: () => { const p = st.presets.find(x => x.id === st.pickPreset); if (p) this.addPreset(p, wk.slice(0, 5)); },
      fillWeek: () => { const p = st.presets.find(x => x.id === st.pickPreset); if (p) this.addPreset(p, wk); },
      savePreset: () => { const t = st.newText.trim(); if (!t) { this.nudgeInput(); return; } this.setState({ newText: '', presets: [...st.presets, { id: Date.now(), s: st.sel, text: t, min: st.newMin }] }); },
      newMin: String(st.newMin), onMin: e => this.setState({ newMin: Number(e.target.value) }),
      minOpts: [0, 10, 20, 30, 40, 50, 60, 90, 120].map(v => ({ v: String(v), l: v ? (v < 60 ? v + '분' : Math.floor(v / 60) + '시간' + (v % 60 ? ' ' + v % 60 + '분' : '')) : '시간 없음' })),
      nudge: !!st.nudge, newText: st.newText, onNew: e => this.setState({ newText: e.target.value }), hasNew: !!st.newText,
      clearNew: () => { this.setState({ newText: '' }); const el = document.getElementById('newtask'); if (el) el.focus(); }
    };
  }
}
