import { DCLogic } from '../dc.js';
import CoachView from '../views/CoachView.jsx';
import { api } from '../backend.js';
import { SC_AREAS, SC_CUT, scAnswered, scScores, scType } from '../startcheck.js';
import { today, shift, parse, studyMin, tasksOn, isClassDay, rate, streak, daysSinceActive, hmKo, SUBJ_NAME } from '../stats.js';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
// 회원 목록 정렬: 처음 누를 때 방향 (이름 가나다 / 숫자 높은 순 / 상태는 살펴볼 회원부터)
const SORT_KEY = 'g9.coach.sort';
const FIRST_DESC = { name: false, streak: true, today: true, rate: true, status: false };
const readSort = () => { try { const v = JSON.parse(localStorage.getItem(SORT_KEY)); return v && v.k in FIRST_DESC ? v : null; } catch (e) { return null; } };
const statusRank = x => x.status === '달성률 하락' ? 0 : /미기록/.test(x.status) ? 1 : x.status === '보통' ? 2 : x.status === '기록 쌓는 중' ? 3 : 4;
const byName = (a, b) => (a.m.name || '').localeCompare(b.m.name || '', 'ko');
function sortInfo(list, sort) {
  if (!sort) return list;
  const val = { streak: x => x.streak, today: x => x.todayMin, rate: x => x.r7, status: x => statusRank(x) }[sort.k];
  return [...list].sort((a, b) => {
    const t = (a.m.terminated ? 1 : 0) - (b.m.terminated ? 1 : 0); if (t) return t;  // 해지는 늘 맨 아래
    const dir = sort.d ? -1 : 1;
    if (sort.k === 'name') return dir * byName(a, b);
    const x = val(a), y = val(b);
    if (x == null || y == null) return x == null && y == null ? byName(a, b) : x == null ? 1 : -1;  // 달성률 기록이 없으면 뒤로
    return dir * (x - y) || (sort.k === 'status' ? (a.r7 ?? 101) - (b.r7 ?? 101) : 0) || byName(a, b);
  });
}
export default class Coach extends DCLogic {
  static View = CoachView;
  constructor(p) { super(p); this.state = { selId: null, q: '', sort: readSort(), members: [], copied: false, loaded: false }; }
  componentDidMount() { this.load(); this.iv = setInterval(() => this.load(), 30000); }
  componentWillUnmount() { clearInterval(this.iv); }
  async load() {
    try { const members = await api.students(); this.setState({ members, loaded: true }); }
    catch (e) { this.setState({ loaded: true, error: e.message }); }
  }
  sortBy(k) {
    const c = this.state.sort; const sort = c && c.k === k ? { k, d: !c.d } : { k, d: FIRST_DESC[k] };
    this.setState({ sort }); try { localStorage.setItem(SORT_KEY, JSON.stringify(sort)); } catch (e) {}
  }
  async setPlan(m, patch) {
    this.setState({ members: this.state.members.map(x => x.id === m.id ? { ...x, data: { ...x.data, ...patch } } : x) });
    await api.patchPlanner(m.id, patch);
  }
  renderVals() {
    const T = today(); const me = this.props.me;
    const ms = [...this.state.members].sort((a, b) => (a.terminated ? 1 : 0) - (b.terminated ? 1 : 0));
    const live = ms.filter(m => !m.terminated);
    const info = ms.map(m => {
      const d = m.data || {};
      const r7 = rate(d, shift(T, -7), shift(T, -1)); const joined = m.created_at ? Math.floor((Date.now() - new Date(m.created_at)) / 86400000) : 99; const idle = Math.min(daysSinceActive(d), joined);
      const status = m.terminated ? '해지' : idle >= 60 ? '오래 미기록' : idle >= 3 ? idle + '일 미기록' : r7 == null ? '기록 쌓는 중' : r7 >= 70 ? '순항' : r7 >= 50 ? '보통' : '달성률 하락';
      return { m, d, r7, status, streak: streak(d), todayMin: studyMin(d, T), wrote: tasksOn(d, T).length > 0, classToday: isClassDay(d, T) };
    });
    const tag = s => s === '순항' ? ['#EEF0F2', '#1F2328'] : s === '보통' || s === '기록 쌓는 중' ? ['#F1F2F4', '#1F2328'] : ['#FBE9EA', '#B42335'];
    const q = this.state.q.trim().toLowerCase().replace(/\s/g, '');
    const shown = sortInfo(info, this.state.sort).filter(x => !q || [x.m.name, x.m.school, x.m.login_id].some(t => (t || '').toLowerCase().replace(/\s/g, '').includes(q)));
    const cm = shown.find(x => x.m.id === this.state.selId) || shown[0] || info.find(x => x.m.id === this.state.selId) || info[0];
    const members = shown.map(x => ({ name: x.m.name, school: x.m.school || '학교 미입력', streak: x.streak,
      today: x.todayMin ? hmKo(x.todayMin) : (x.wrote ? '0분' : '미작성'), rate: x.r7 == null ? 0 : x.r7, status: x.status,
      id: x.m.id, on: cm === x, bg: cm === x ? '#F4F5F7' : '#fff', barColor: (x.r7 || 0) >= 70 ? '#59616B' : '#D6304A',
      tagBg: tag(x.status)[0], tagFg: tag(x.status)[1], pick: () => this.setState({ selId: x.m.id }) }));
    const rates = info.filter(x => !x.m.terminated).map(x => x.r7).filter(r => r != null);
    const watch = info.filter(x => !x.m.terminated && tag(x.status)[1] === '#B42335').length;
    const liveInfo = info.filter(x => !x.m.terminated);

    let cur = { name: '', school: '', next: '', time: '', bars: [], checks: [] }; let dayChips = [];
    if (cm) {
      const d = cm.d; const days = d.classDays || []; const time = d.classTime || '';
      let next = '미정';
      for (let i = 0; i < 21; i++) { const k = shift(T, i); if (isClassDay(d, k)) { const dd = parse(k); next = (dd.getMonth() + 1) + '.' + dd.getDate() + ' (' + DOW[dd.getDay()] + ')' + (time ? ' ' + time : ''); break; } }
      dayChips = [1, 2, 3, 4, 5, 6, 0].map(n => { const on = days.includes(n); return { l: DOW[n], on: on ? 'true' : 'false',
        ring: on ? '#1F2328' : '#D5D8DD', bg: on ? '#1F2328' : '#fff', fg: on ? '#fff' : (n === 0 ? '#D6304A' : '#1F2328'),
        toggle: () => this.setPlan(cm.m, { classDays: on ? days.filter(x => x !== n) : [...days, n] }) }; });
      const mins = Array.from({ length: 14 }, (_, i) => studyMin(d, shift(T, i - 13)));
      const mx = Math.max(60, ...mins);
      let last = null; for (let i = 1; i < 60; i++) { const k = shift(T, -i); if (isClassDay(d, k)) { last = k; break; } }
      const from = last || shift(T, -6);
      const ts = (d.tasks || []).filter(t => t.date >= from && t.date <= T);
      const by = {}; ts.forEach(t => { (by[t.s] = by[t.s] || [0, 0])[1]++; if (t.done) by[t.s][0]++; });
      const checks = Object.keys(by).map(s => ({ t: (SUBJ_NAME[s] || s) + ' 할 일', r: by[s][0] + '/' + by[s][1], color: by[s][0] / by[s][1] >= 0.7 ? '#1F2328' : '#B42335' }));
      if (!checks.length) checks.push({ t: last ? '지난 수업(' + (parse(last).getMonth() + 1) + '.' + parse(last).getDate() + ') 이후 세운 할 일이 없어요' : '아직 세운 할 일이 없어요', r: '', color: '#59616B' });
      cur = { name: cm.m.name, school: cm.m.school || '학교 미입력', next, time,
        bars: mins.map((v, i) => ({ px: Math.max(3, Math.round(v / mx * 70)), bg: i === 13 ? '#D6304A' : '#D5D8DD' })), checks,
        plannerHref: '#/planner/' + cm.m.id, reportHref: '#/report/' + cm.m.id,
        removeLabel: this.state.confirmRemove === cm.m.id ? '한 번 더 눌러 삭제' : (cm.m.terminated ? cm.m.name + ' 회원 목록에서 삭제' : cm.m.name + ' 회원을 담당에서 빼기'),
        terminated: !!cm.m.terminated,
        remove: async () => {
          if (this.state.confirmRemove !== cm.m.id) { this.setState({ confirmRemove: cm.m.id }); return; }
          await api.removeMember(cm.m.id); this.setState({ confirmRemove: null, selId: null }); this.load();
        } };
    }
    let sc = { tag: '-', tagFg: '#8A929C', note: '', href: '#/coach', btn: '' };
    if (cm) {
      const r = cm.d.startCheck || {}; const n = scAnswered(r.answers); const href = '#/startcheck/' + cm.m.id;
      if (r.doneAt) {
        const scores = r.scores || scScores(r.answers); const dd = new Date(r.doneAt);
        sc = { done: true, tag: (dd.getMonth() + 1) + '.' + dd.getDate() + ' 검사', tagFg: '#59616B', type: r.type || scType(scores),
          scores: SC_AREAS.map((a, i) => ({ a, v: scores[i], low: scores[i] < SC_CUT })),
          curNote: r.grade && r.level ? r.grade + ' · ' + r.level + ' 기준 추천 커리큘럼이 준비돼 있어요.' : '학년과 성적대를 고르면 12단계 추천 커리큘럼이 나와요.',
          href, btn: '결과 · 추천 커리큘럼 보기' };
      } else if (n) sc = { tag: '검사 중 ' + n + '/80', tagFg: '#1D4ED8', note: '학생이 검사를 하고 있어요. 남은 문항을 마치면 결과가 여기에 나타나요.', href, btn: '이어서 함께 검사하기' };
      else sc = { tag: '검사 전', tagFg: '#B42335', note: '자기만족도 · 자기통제력 · 학습환경 · 진로이해를 보는 80문항 진단이에요. 학생이 플래너에서 직접 하거나, 수업 중에 함께 할 수 있어요.', href, btn: '함께 검사하기' };
    }
    const timeOpts = ['', '10:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
    const dd = parse(T);
    const so = this.state.sort;
    const heads = [['name', '회원'], ['streak', '연속'], ['today', '오늘 순공'], ['rate', '지난 7일 달성률'], ['status', '상태']].map(([k, l]) => ({ k, l, on: !!so && so.k === k,
      mark: so && so.k === k ? (so.d ? '▼' : '▲') : '↕', aria: so && so.k === k ? (so.d ? '내림차순' : '오름차순') : '정렬 안 함', sort: () => this.sortBy(k) }));
    return { heads, q: this.state.q, onQ: e => this.setState({ q: e.target.value }), clearQ: () => this.setState({ q: '' }), found: q ? shown.length : null, members, cur, sc, dayChips, timeOpts, empty: this.state.loaded && !ms.length, hasMembers: ms.length > 0,
      onTime: e => cm && this.setPlan(cm.m, { classTime: e.target.value }),
      subtitle: '담당 회원 ' + live.length + '명' + (ms.length > live.length ? ' (해지 ' + (ms.length - live.length) + '명)' : '') + ' · 오늘 ' + (dd.getMonth() + 1) + '.' + dd.getDate(),
      kWritten: liveInfo.filter(x => x.wrote).length + ' / ' + live.length + '명',
      kRate: rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) + '%' : '-',
      kWatch: watch + '명', kClass: liveInfo.filter(x => x.classToday).length + '건',
      inviteCode: me.invite_code || '-', myName: me.name,
      signOut: () => api.signOut() };
  }
}
