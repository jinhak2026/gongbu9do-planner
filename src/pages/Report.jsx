import { DCLogic } from '../dc.js';
import ReportView from '../views/ReportView.jsx';
import { toPng } from 'html-to-image';
import { today, shift, parse, studyMin, rate, streak, SUBJ_NAME } from '../stats.js';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export default class Report extends DCLogic {
  static View = ReportView;
  constructor(p) {
    super(p);
    const { student, data } = p; const T = today(); const from = shift(T, -6);
    const r = rate(data, from, T); const first = student.name.length > 2 ? student.name.slice(1) : student.name;
    const msg = '안녕하세요, ' + first + ' 학부모님. 공부9도 코치입니다.\n'
      + '이번 주 ' + first + '(이)는 ' + (r == null ? '계획을 함께 세우기 시작했어요.' : '계획의 ' + r + '%를 지켰어요.') + '\n'
      + '다음 주도 함께 계획을 세우고 점검하겠습니다.\n집에서 한마디 칭찬 부탁드려요!';
    this.state = { msg, copied: false, img: '', on: { time: true, rate: true, streak: true, plan: false } };
    this.cardRef = el => { this.card = el; };
  }
  renderVals() {
    const { student, data } = this.props; const st = this.state; const T = today(); const from = shift(T, -6);
    const L = { time: '공부 시간', rate: '달성률', streak: '연속 기록', plan: '다음 주 계획' };
    const opts = Object.keys(L).map(k => ({ label: L[k], bg: st.on[k] ? '#1F2328' : '#fff', fg: st.on[k] ? '#fff' : '#1F2328', ring: '#1F2328',
      toggle: () => this.setState({ on: { ...st.on, [k]: !st.on[k] } }) }));
    const add = t => () => this.setState({ msg: this.state.msg + '\n' + t });
    let nextClass = ''; for (let i = 1; i < 21; i++) { const k = shift(T, i); const mv = data.classMoves || {};
      const isC = Object.values(mv).includes(k) || (!(k in mv) && (data.classDays || []).includes(parse(k).getDay()));
      if (isC) { const d = parse(k); nextClass = (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + DOW[d.getDay()] + ')'; break; } }
    const chips = [
      { label: '칭찬 문장', add: add('꾸준함이 정말 많이 좋아졌어요.') },
      { label: '보완점', add: add('다만 ○○ 과목은 조금 더 시간이 필요해 보여요.') },
      { label: '다음 수업', add: add(nextClass ? '다음 수업은 ' + nextClass + '입니다.' : '다음 수업 일정은 따로 안내드릴게요.') }
    ];
    const mins = Array.from({ length: 7 }, (_, i) => studyMin(data, shift(from, i)));
    const mx = Math.max(60, ...mins); const total = mins.reduce((a, b) => a + b, 0);
    const week = mins.map((m, i) => ({ d: DOW[parse(shift(from, i)).getDay()], px: Math.round(m / mx * 70) }));
    const r = rate(data, from, T);
    const tiles = [];
    if (st.on.time) tiles.push({ l: '주간 순공', v: Math.floor(total / 60) + 'h ' + (total % 60) + 'm', c: '#1F2328' });
    if (st.on.rate) tiles.push({ l: '계획 달성률', v: r == null ? '-' : r + '%', c: '#D6304A' });
    if (st.on.streak) tiles.push({ l: '연속 기록', v: streak(data) + '일', c: '#1F2328' });
    const plan = (data.tasks || []).filter(t => t.date > T && t.date <= shift(T, 7)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .map(t => { const d = parse(t.date); return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + (SUBJ_NAME[t.s] || '') + ' · ' + t.text; });
    if (!plan.length) plan.push('아직 다음 주 할 일이 없어요');
    const f = parse(from), t = parse(T);
    return { opts, chips, week, tiles, plan, showPlan: st.on.plan, cardRef: this.cardRef,
      name: student.name, who: student.name + (student.school ? ' · ' + student.school : ''),
      range: (f.getMonth() + 1) + '.' + pad2(f.getDate()) + ' – ' + (t.getMonth() + 1) + '.' + pad2(t.getDate()),
      msg: st.msg, msgShort: st.msg.split('\n').slice(1, 3).join('\n'),
      onMsg: e => this.setState({ msg: e.target.value, copied: false }),
      copyLabel: st.copied ? '복사됨' : '메시지 복사',
      markCopied: () => { navigator.clipboard && navigator.clipboard.writeText(st.msg); this.setState({ copied: true }); },
      imgLabel: st.img || '이미지 저장',
      saveImage: async () => {
        if (!this.card) return; this.setState({ img: '만드는 중…' });
        try { const url = await toPng(this.card, { pixelRatio: 2, backgroundColor: '#ffffff' });
          const a = document.createElement('a'); a.href = url; a.download = '공부9도_리포트_' + student.name + '_' + T + '.png'; a.click(); this.setState({ img: '저장됨' }); }
        catch (e) { this.setState({ img: '저장 실패' }); }
      } };
  }
}
const pad2 = n => String(n).padStart(2, '0');
