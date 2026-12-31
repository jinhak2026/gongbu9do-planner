import { DCLogic } from '../dc.js';
import CoachView from '../views/CoachView.jsx';
import { api } from '../backend.js';
import { SC_AREAS, SC_CUT, scAnswered, scScores, scType } from '../startcheck.js';
import { HAS_BOOK } from '../config.js';
import { today, shift, parse, isClassDay, hmKo, SUBJ_NAME } from '../stats.js';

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
  constructor(p) { super(p); this.state = { selId: null, q: '', sort: readSort(), members: [], detail: {}, notes: {}, draft: {}, share: {}, editNote: null, delNote: null, noteErr: '', loaded: false }; }
  componentDidMount() {
    this.load();
    const hw = () => api.homeworkCoach().then(L => this.setState({ hwWait: L.filter(h => h.status === 'sent').length })).catch(() => {});
    hw(); this.offHw = api.subscribeHomework(null, hw);
    // 화면을 보고 있을 때만 1분마다 새로 받고, 다시 돌아오면 바로 한 번 받음
    this.iv = setInterval(() => { if (!document.hidden) this.load(); }, 60000);
    this.onVis = () => { if (!document.hidden && Date.now() - (this.at || 0) > 10000) this.load(); };
    document.addEventListener('visibilitychange', this.onVis);
  }
  componentWillUnmount() { if (this.offHw) this.offHw(); clearInterval(this.iv); document.removeEventListener('visibilitychange', this.onVis); }
  componentDidUpdate() { this.need(); }
  async load() {
    this.at = Date.now();
    try { const members = await api.coachOverview(today()); this.fresh = {}; this.setState({ members, loaded: true, error: '' }); }
    catch (e) { this.setState({ loaded: true, error: e.message }); }
  }
  // 오른쪽에 보이는 회원의 자세한 숫자와 메모만 따로 받음
  need() {
    const id = this.curId; if (!id || !this.fresh || this.fresh[id]) return; this.fresh[id] = true;
    api.coachStudent(id, today()).then(d => this.setState(s => ({ detail: { ...s.detail, [id]: d } }))).catch(e => this.setState({ error: e.message }));
    this.loadNotes(id);
  }
  async loadNotes(id) { try { const n = await api.notes(id); this.setState(s => ({ notes: { ...s.notes, [id]: n } })); } catch (e) { this.setState({ noteErr: '메모를 불러오지 못했어요' }); } }
  async noteDo(id, fn, after) {
    if (this.noteBusy) return; this.noteBusy = true; this.setState({ noteErr: '' });
    try { await fn(); this.setState(after); await this.loadNotes(id); }
    catch (e) { this.setState({ noteErr: '저장하지 못했어요. 잠시 후 다시 해 주세요.' }); }
    this.noteBusy = false;
  }
  async setPlan(m, patch) {
    this.setState({ members: this.state.members.map(x => x.id === m.id ? { ...x, ...patch } : x) });
    try { await api.patchPlanner(m.id, patch); } catch (e) { this.setState({ error: e.message }); this.load(); }
  }
  sortBy(k) {
    const c = this.state.sort; const sort = c && c.k === k ? { k, d: !c.d } : { k, d: FIRST_DESC[k] };
    this.setState({ sort }); try { localStorage.setItem(SORT_KEY, JSON.stringify(sort)); } catch (e) {}
  }
  renderVals() {
    const T = today(); const me = this.props.me;
    const ms = [...this.state.members].sort((a, b) => (a.terminated ? 1 : 0) - (b.terminated ? 1 : 0));
    const live = ms.filter(m => !m.terminated);
    const info = ms.map(m => {
      const r7 = m.r7; const joined = m.created_at ? Math.floor((Date.now() - new Date(m.created_at)) / 86400000) : 99; const idle = Math.min(m.idle, joined);
      const status = m.terminated ? '해지' : idle >= 60 ? '오래 미기록' : idle >= 3 ? idle + '일 미기록' : r7 == null ? '기록 쌓는 중' : r7 >= 70 ? '순항' : r7 >= 50 ? '보통' : '달성률 하락';
      return { m, r7, status, streak: m.streak, todayMin: m.todayMin, wrote: m.wrote, classToday: isClassDay(m, T) };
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

    this.curId = cm ? cm.m.id : null;
    let cur = { name: '', school: '', next: '', bars: [], checks: [] }; let dayChips = [];
    if (cm) {
      const d = cm.m; const days = d.classDays || []; const det = this.state.detail[d.id];
      let next = '미정';
      for (let i = 0; i < 21; i++) { const k = shift(T, i); if (isClassDay(d, k)) { const dd = parse(k); next = (dd.getMonth() + 1) + '.' + dd.getDate() + ' (' + DOW[dd.getDay()] + ')'; break; } }
      dayChips = [1, 2, 3, 4, 5, 6, 0].map(n => { const on = days.includes(n); return { l: DOW[n], on: on ? 'true' : 'false',
        ring: on ? '#1F2328' : '#D5D8DD', bg: on ? '#1F2328' : '#fff', fg: on ? '#fff' : (n === 0 ? '#D6304A' : '#1F2328'),
        toggle: () => this.setPlan(cm.m, { classDays: on ? days.filter(x => x !== n) : [...days, n] }) }; });
      const mins = det ? det.mins : Array(14).fill(0);
      const mx = Math.max(60, ...mins);
      let last = null; for (let i = 1; i < 60; i++) { const k = shift(T, -i); if (isClassDay(d, k)) { last = k; break; } }
      const from = last || shift(T, -6);
      const by = {}; Object.entries(det ? det.by : {}).forEach(([k, o]) => { if (k >= from && k <= T) Object.entries(o).forEach(([sj, [dn, n]]) => { const c = by[sj] = by[sj] || [0, 0]; c[0] += dn; c[1] += n; }); });
      const checks = Object.keys(SUBJ_NAME).filter(s => by[s]).map(s => ({ t: SUBJ_NAME[s], r: by[s][0] + '/' + by[s][1], color: by[s][0] / by[s][1] >= 0.7 ? '#1F2328' : '#B42335' }));
      if (!det) checks.push({ t: '불러오는 중…', r: '', color: '#59616B' });
      else if (!checks.length) checks.push({ t: last ? '지난 수업(' + (parse(last).getMonth() + 1) + '.' + parse(last).getDate() + ') 이후 세운 할 일이 없어요' : '아직 세운 할 일이 없어요', r: '', color: '#59616B' });
      cur = { name: cm.m.name, school: cm.m.school || '학교 미입력', next,
        bars: mins.map((v, i) => ({ px: Math.max(3, Math.round(v / mx * 70)), bg: i === 13 ? '#D6304A' : '#D5D8DD' })), checks,
        openHref: (HAS_BOOK ? '#/workbook/' : '#/planner/') + cm.m.id, openLabel: HAS_BOOK ? '워크북 열기' : '플래너 보기', reportHref: '#/report/' + cm.m.id,
        removeLabel: this.state.confirmRemove === cm.m.id ? '한 번 더 눌러 삭제' : (cm.m.terminated ? cm.m.name + ' 회원 목록에서 삭제' : cm.m.name + ' 회원을 담당에서 빼기'),
        terminated: !!cm.m.terminated,
        remove: async () => {
          if (this.state.confirmRemove !== cm.m.id) { this.setState({ confirmRemove: cm.m.id }); return; }
          await api.removeMember(cm.m.id); this.setState({ confirmRemove: null, selId: null }); this.load();
        } };
    }
    let sc = { tag: '-', tagFg: '#8A929C', note: '', href: '#/coach', btn: '' };
    if (cm) {
      const r = cm.m.sc || {}; const n = scAnswered(r.answers); const href = '#/startcheck/' + cm.m.id;
      if (r.doneAt) {
        const scores = r.scores || scScores(r.answers); const dd = new Date(r.doneAt);
        sc = { done: true, tag: (dd.getMonth() + 1) + '.' + dd.getDate() + ' 검사', tagFg: '#59616B', type: r.type || scType(scores),
          scores: SC_AREAS.map((a, i) => ({ a, v: scores[i], low: scores[i] < SC_CUT })),
          curNote: r.grade && r.level ? r.grade + ' · ' + r.level + ' 기준 추천 커리큘럼이 준비돼 있어요.' : '학년과 성적대를 고르면 12단계 추천 커리큘럼이 나와요.',
          href, btn: '결과 · 추천 커리큘럼 보기' };
      } else if (n) sc = { tag: '검사 중 ' + n + '/80', tagFg: '#1D4ED8', note: '학생이 검사를 하고 있어요. 남은 문항을 마치면 결과가 여기에 나타나요.', href, btn: '이어서 함께 검사하기' };
      else sc = { tag: '검사 전', tagFg: '#B42335', note: '자기만족도 · 자기통제력 · 학습환경 · 진로이해를 보는 80문항 진단이에요. 학생이 플래너에서 직접 하거나, 수업 중에 함께 할 수 있어요.', href, btn: '함께 검사하기' };
    }
    const dd = parse(T);
    let note = null;
    if (cm) {
      const id = cm.m.id, S = this.state, text = S.draft[id] || '';
      note = { text, busy: !text.trim(), err: S.noteErr, loading: !S.notes[id], onText: e => { const t = e.target.value; this.setState(s => ({ draft: { ...s.draft, [id]: t } })); },
        shared: !!S.share[id], onShared: e => { const c = e.target.checked; this.setState(s => ({ share: { ...s.share, [id]: c } })); },
        save: () => text.trim() && this.noteDo(id, () => api.addNote(id, text.trim(), S.share[id]), s => ({ draft: { ...s.draft, [id]: '' }, share: { ...s.share, [id]: false } })),
        list: (S.notes[id] || []).map(n => { const w = new Date(n.created_at); const ed = S.editNote && S.editNote.id === n.id ? S.editNote : null;
          return { id: n.id, body: n.body, by: n.author_name || '이전 코치', mine: n.author_id === me.id, shared: !!n.shared,
            when: (w.getFullYear() !== new Date().getFullYear() ? w.getFullYear() + '.' : '') + (w.getMonth() + 1) + '.' + w.getDate() + ' (' + DOW[w.getDay()] + ')',
            edit: ed, startEdit: () => this.setState({ editNote: { id: n.id, text: n.body, shared: !!n.shared }, delNote: null }), onEdit: e => this.setState({ editNote: { ...ed, text: e.target.value } }), onEditShared: e => this.setState({ editNote: { ...ed, shared: e.target.checked } }), cancel: () => this.setState({ editNote: null }),
            saveEdit: () => ed && ed.text.trim() && this.noteDo(id, () => api.editNote(n.id, ed.text.trim(), ed.shared), { editNote: null }),
            delLabel: S.delNote === n.id ? '한 번 더 눌러 삭제' : '삭제', delArmed: S.delNote === n.id,
            remove: () => S.delNote !== n.id ? this.setState({ delNote: n.id }) : this.noteDo(id, () => api.removeNote(n.id), { delNote: null }) }; }) };
    }
    const so = this.state.sort;
    const heads = [['name', '회원'], ['streak', '연속'], ['today', '오늘 순공'], ['rate', '지난 7일 달성률'], ['status', '상태']].map(([k, l]) => ({ k, l, on: !!so && so.k === k,
      mark: so && so.k === k ? (so.d ? '▼' : '▲') : '↕', aria: so && so.k === k ? (so.d ? '내림차순' : '오름차순') : '정렬 안 함', sort: () => this.sortBy(k) }));
    return { hwWait: this.state.hwWait || 0, heads, q: this.state.q, onQ: e => this.setState({ q: e.target.value }), clearQ: () => this.setState({ q: '' }), found: q ? shown.length : null, members, cur, sc, note, dayChips, error: this.state.error, empty: this.state.loaded && !ms.length, hasMembers: ms.length > 0,
      subtitle: '담당 회원 ' + live.length + '명' + (ms.length > live.length ? ' (해지 ' + (ms.length - live.length) + '명)' : '') + ' · 오늘 ' + (dd.getMonth() + 1) + '.' + dd.getDate(),
      kWritten: liveInfo.filter(x => x.wrote).length + ' / ' + live.length + '명',
      kRate: rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) + '%' : '-',
      kWatch: watch + '명', kClass: liveInfo.filter(x => x.classToday).length + '건',
      inviteCode: me.invite_code || '-', myName: me.name,
      signOut: () => api.signOut() };
  }
}
