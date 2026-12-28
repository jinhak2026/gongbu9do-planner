// Data layer. With Supabase keys in config.js it uses Supabase (auth, DB, realtime).
// Without keys it runs in "체험 모드": everything is kept in this browser's localStorage,
// and tabs of the same browser sync with each other (BroadcastChannel).
import { coachRow, coachDetail } from './stats.js';
import { applyPlan } from './wbplan.js';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const mode = SUPABASE_URL && SUPABASE_ANON_KEY ? 'supabase' : 'demo';
export const clientId = Math.random().toString(36).slice(2) + Date.now().toString(36);

const ID_DOMAIN = 'example.com';
const toEmail = id => (id.includes('@') ? id.trim().toLowerCase() : id.trim().toLowerCase() + '@' + ID_DOMAIN);
const KO_ERR = msg => {
  const m = String(msg || '');
  if (/Invalid login credentials/i.test(m)) return '아이디 또는 비밀번호가 맞지 않아요';
  if (/already registered|already exists/i.test(m)) return '이미 쓰고 있는 아이디예요';
  if (/Password should be at least/i.test(m)) return '비밀번호는 6자 이상으로 해 주세요';
  if (/should be different from the old/i.test(m)) return '지금 비밀번호와 다른 비밀번호로 해 주세요';
  if (/Email not confirmed/i.test(m)) return '이메일 인증이 꺼져 있지 않아요 (Supabase 설정에서 Confirm email 끄기)';
  if (/confirmation email/i.test(m)) return 'Supabase 설정에서 Confirm email 을 꺼 주세요';
  if (/Database error saving new user/i.test(m)) return '코치ID를 다시 확인해 주세요';
  return m;
};

/* ------------------------------------------------------------------ Supabase */
function supabaseBackend() {
  // 자동 로그인: 켜면 localStorage(창을 닫아도 유지), 끄면 sessionStorage(창을 닫으면 로그아웃)
  const REM = 'g9.remember';
  const store = {
    getItem: k => { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch (_) { return null; } },
    setItem: (k, v) => { try { const keep = localStorage.getItem(REM) === '1'; (keep ? localStorage : sessionStorage).setItem(k, v); (keep ? sessionStorage : localStorage).removeItem(k); } catch (_) {} },
    removeItem: k => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (_) {} }
  };
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, storage: store } });
  const fail = e => { throw new Error(KO_ERR(e.message)); };
  return {
    async session() { const { data } = await sb.auth.getSession(); return data.session ? data.session.user.id : null; },
    onAuth(cb) { const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s ? s.user.id : null)); return () => data.subscription.unsubscribe(); },
    async signUp({ loginId, password, name, role, school, invite }) {
      const { error } = await sb.auth.signUp({ email: toEmail(loginId), password,
        options: { data: { name, role, school, invite, login_id: loginId.trim().toLowerCase() } } });
      if (error) fail(error);
      const { data } = await sb.auth.getSession();
      if (!data.session) {
        const r = await sb.auth.signInWithPassword({ email: toEmail(loginId), password });
        if (r.error) fail(r.error);
      }
    },
    async checkCode(code, role) {
      const { data, error } = await sb.rpc('check_code', { code, as_role: role });
      if (error) fail(error);
      if (data !== 'ok') throw new Error(data);
    },
    async signIn(loginId, password, name, remember) {
      try { if (remember) localStorage.setItem(REM, '1'); else localStorage.removeItem(REM); } catch (_) {}
      const { data, error } = await sb.auth.signInWithPassword({ email: toEmail(loginId), password });
      if (error) fail(error);
      const { data: p } = await sb.from('profiles').select('name, role').eq('id', data.user.id).maybeSingle();
      const norm = x => String(x || '').replace(/\s/g, '');
      if (!p || (p.role !== 'admin' && norm(p.name) !== norm(name))) {
        await sb.auth.signOut();
        throw new Error(!p ? '등록된 명단에 없는 계정이에요' : '아이디와 이름이 맞지 않아요');
      }
    },
    async changePassword(pw) {
      const { error } = await sb.auth.updateUser({ password: pw }); if (error) fail(error);
      const r = await sb.rpc('finish_pw_change'); if (r.error) fail(r.error);
    },
    async adminImport(rows) { const { data, error } = await sb.rpc('admin_import', { rows }); if (error) fail(error); return data; },
    async adminResetPw(uid) { const { error } = await sb.rpc('admin_reset_pw', { uid }); if (error) fail(error); },
    async signOut() { await sb.auth.signOut(); },
    async me() {
      const { data: u } = await sb.auth.getUser(); if (!u.user) return null;
      const { data, error } = await sb.from('profiles').select('*').eq('id', u.user.id).single();
      if (error) fail(error);
      if (data.coach_id) {
        const c = await sb.from('profiles').select('name').eq('id', data.coach_id).single();
        data.coach_name = c.data ? c.data.name : '';
      }
      return data;
    },
    async updateMe(patch) { const { data: u } = await sb.auth.getUser(); const { error } = await sb.from('profiles').update(patch).eq('id', u.user.id); if (error) fail(error); },
    async joinCoach(code) { const { data, error } = await sb.rpc('join_coach', { code }); if (error) fail(error); return data; },
    async removeMember(sid) { const { error } = await sb.rpc('remove_member', { sid }); if (error) fail(error); },
    async coachOverview(t) { const { data, error } = await sb.rpc('coach_overview', { t }); if (error) fail(error); return data || []; },
    async coachStudent(sid, t) { const { data, error } = await sb.rpc('coach_student', { sid, t }); if (error) fail(error); return data; },
    async notes(sid) { const { data, error } = await sb.from('coach_notes').select('id, author_id, author_name, body, shared, created_at').eq('student_id', sid).order('created_at', { ascending: false }).limit(200); if (error) fail(error); return data || []; },
    async addNote(sid, body, shared) { const { error } = await sb.from('coach_notes').insert({ student_id: sid, body, shared: !!shared }); if (error) fail(error); },
    async editNote(id, body, shared) { const { error } = await sb.from('coach_notes').update({ body, shared: !!shared }).eq('id', id); if (error) fail(error); },
    async removeNote(id) { const { error } = await sb.from('coach_notes').delete().eq('id', id); if (error) fail(error); },
    async profile(id) { const { data, error } = await sb.from('profiles').select('*').eq('id', id).single(); if (error) fail(error); return data; },
    async loadPlanner(sid) {
      const { data, error } = await sb.from('planners').select('data').eq('student_id', sid).maybeSingle();
      if (error) fail(error);
      return data ? data.data : {};
    },
    async logActivity(k) { try { await sb.rpc('log_activity', { k }); } catch (_) {} },
    async sendFeedback(msg, page, device) { const { error } = await sb.rpc('send_feedback', { msg, pg: page, dev: device }); if (error) fail(error); },
    async adminFeedback() { const { data, error } = await sb.rpc('admin_feedback'); if (error) fail(error); return data || []; },
    async adminFeedbackUpdate(fid, chk, del) { const { error } = await sb.rpc('admin_feedback_update', { fid, chk: !!chk, del: !!del }); if (error) fail(error); },
    async adminFeedbackReply(fid, txt) { const { error } = await sb.rpc('admin_feedback_reply', { fid, txt }); if (error) fail(error); },
    async myFeedback() { const { data, error } = await sb.rpc('my_feedback'); if (error) fail(error); return data || []; },
    async myFeedbackSeen() { const { error } = await sb.rpc('my_feedback_seen'); if (error) fail(error); },
    async adminAccounts() { const { data, error } = await sb.rpc('admin_accounts'); if (error) fail(error); return data || []; },
    async adminOverview() { const { data, error } = await sb.rpc('admin_overview'); if (error) fail(error); return data; },
    async adminList(rl, q, off, lim, srt = 'name', dsc = false) { const { data, error } = await sb.rpc('admin_list', { rl, q: q || '', off, lim, srt, dsc }); if (error) fail(error); return data; },
    async adminCoachOptions() { const { data, error } = await sb.rpc('admin_coach_options'); if (error) fail(error); return data || []; },
    async adminKnownLogins(ids) { const { data, error } = await sb.rpc('admin_known_logins', { ids }); if (error) fail(error); return data || []; },
    async adminActivity(days) { const { data, error } = await sb.rpc('admin_activity', { days }); if (error) fail(error); return data || []; },
    async adminCodes() { const { data, error } = await sb.rpc('admin_codes'); if (error) fail(error); return data || []; },
    async adminAddCode(code, note, admin) { const { error } = await sb.rpc('admin_add_code', { code, note, admin }); if (error) fail(error); },
    async adminDeleteCode(code) { const { error } = await sb.rpc('admin_delete_code', { code }); if (error) fail(error); },
    async adminUpdateUser(uid, patch) { const { error } = await sb.rpc('admin_update_user', { uid, patch }); if (error) fail(error); },
    async adminUserAction(action, uid, password) {
      const { data, error } = await sb.functions.invoke('admin-users', { body: { action, uid, password } });
      if (error) { let m = error.message; try { const b = await error.context.json(); if (b && b.error) m = b.error; } catch (_) {} throw new Error(m); }
      if (data && data.error) throw new Error(data.error);
    },
    async patchPlanner(sid, patch) { const { error } = await sb.rpc('patch_planner', { sid, patch, cid: clientId }); if (error) fail(error); },
    subscribePlanner(sid, me, onRemote, onPresence) {
      const ch = sb.channel('planner-' + sid, { config: { presence: { key: me.id + ':' + clientId } } });
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'planners', filter: 'student_id=eq.' + sid }, p => {
        if (p.new && p.new.client_id !== clientId) onRemote(p.new.data || {});
      });
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState();
        onPresence(Object.values(st).flat().filter(x => x.uid !== me.id));
      });
      ch.subscribe(async s => { if (s === 'SUBSCRIBED') await ch.track({ uid: me.id, name: me.name, role: me.role }); });
      return () => { sb.removeChannel(ch); };
    },
    // 워크북 → 플래너: 바뀐 할 일만 서버에서 합침 (플래너 화면들은 실시간으로 받음)
    async patchPlan(sid, patch) { const { error } = await sb.rpc('patch_plan', { sid, patch }); if (error) fail(error); },
    subscribePlan(sid, onData) {
      const ch = sb.channel('workbook-plan-' + sid);
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'planners', filter: 'student_id=eq.' + sid }, p => { if (p.new && p.new.data) onData(p.new.data); });
      ch.subscribe(s => { if (s === 'SUBSCRIBED') this.loadPlanner(sid).then(onData).catch(() => {}); });
      return () => { sb.removeChannel(ch); };
    },
    async loadWorkbook(sid) {
      const { data, error } = await sb.from('workbooks').select('key, data').eq('student_id', sid);
      if (error) fail(error);
      return Object.fromEntries(data.map(r => [r.key, r.data]));
    },
    async patchWorkbook(sid, patch) { const { error } = await sb.rpc('patch_workbook', { sid, patch }); if (error) fail(error); },
    subscribeWorkbook(sid, onRows) {
      const ch = sb.channel('workbook-' + sid);
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'workbooks', filter: 'student_id=eq.' + sid }, p => { if (p.new && p.new.key) onRows({ [p.new.key]: p.new.data }); });
      // 연결되거나 끊겼다 다시 이어지면 그 사이에 바뀐 것을 한 번에 받음
      ch.subscribe(s => { if (s === 'SUBSCRIBED') this.loadWorkbook(sid).then(onRows).catch(() => {}); });
      return () => { sb.removeChannel(ch); };
    }
  };
}

/* ---------------------------------------------------------------- 체험 모드 */
function demoBackend() {
  const LS = localStorage, SS = sessionStorage;
  const read = (k, d) => { try { return JSON.parse(LS.getItem(k)) ?? d; } catch (_) { return d; } };
  const write = (k, v) => LS.setItem(k, JSON.stringify(v));
  const users = () => read('g9.users', {});
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('g9-demo') : null;
  const authCbs = new Set();
  const uid = () => SS.getItem('g9.session');
  const setSession = id => { if (id) SS.setItem('g9.session', id); else SS.removeItem('g9.session'); authCbs.forEach(cb => cb(id)); };
  const pub = u => { const { password, ...rest } = u; return rest; };
  const err = m => { throw new Error(m); };
  return {
    async session() { return uid(); },
    onAuth(cb) { authCbs.add(cb); return () => authCbs.delete(cb); },
    async signUp({ loginId, password, name, role, school, invite }) {
      const all = users(); const lid = loginId.trim().toLowerCase();
      if (Object.values(all).some(u => u.login_id === lid)) err('이미 쓰고 있는 아이디예요');
      if (password.length < 6) err('비밀번호는 6자 이상으로 해 주세요');
      const id = 'u' + Date.now().toString(36);
      const coach = invite ? Object.values(all).find(u => u.role === 'coach' && u.invite_code === invite.trim().toUpperCase()) : null;
      all[id] = { id, login_id: lid, password, name, role, school: school || '', coach_id: role === 'student' && coach ? coach.id : null,
        invite_code: role === 'coach' ? invite.trim().toUpperCase() : null, created_at: new Date().toISOString() };
      write('g9.users', all); setSession(id);
    },
    async checkCode(c, role) {
      const code = (c || '').trim().toUpperCase(); if (!code) err('코치ID를 넣어 주세요');
      const coaches = Object.values(users()).filter(u => u.role === 'coach');
      if (role === 'coach' && coaches.some(u => u.invite_code === code)) err('이미 가입에 쓰인 코치ID예요');
      if (role !== 'coach' && !coaches.some(u => u.invite_code === code)) err('코치ID를 찾을 수 없어요. 담당 선생님께 확인해 주세요');
    },
    async signIn(loginId, password) {
      const u = Object.values(users()).find(x => x.login_id === loginId.trim().toLowerCase());
      if (!u || u.password !== password) err('아이디 또는 비밀번호가 맞지 않아요');
      setSession(u.id);
    },
    async changePassword(pw) { const all = users(); Object.assign(all[uid()], { password: pw, must_change_pw: false }); write('g9.users', all); },
    async adminImport() { err('체험 모드에서는 명단을 올릴 수 없어요'); },
    async adminResetPw() { err('체험 모드에서는 쓸 수 없어요'); },
    async signOut() { setSession(null); },
    async me() {
      // 오프라인 한 파일 버전: 로그인 없이 이 컴퓨터의 '나' 계정으로 바로 열림
      if (!users()[uid()]) { const all = users(); let u = Object.values(all).find(x => x.login_id === 'me');
        if (!u) { const id = 'u' + Date.now().toString(36); u = all[id] = { id, login_id: 'me', password: '', name: '나', role: 'student', school: '', coach_id: null, invite_code: null, created_at: new Date().toISOString() }; write('g9.users', all); }
        SS.setItem('g9.session', u.id); }
      const u = users()[uid()]; if (!u) return null; const c = u.coach_id && users()[u.coach_id]; return { ...pub(u), coach_name: c ? c.name : '' }; },
    async updateMe(patch) { const all = users(); Object.assign(all[uid()], { name: patch.name ?? all[uid()].name, school: patch.school ?? all[uid()].school }); write('g9.users', all); },
    async joinCoach(c) {
      const all = users(); const coach = Object.values(all).find(u => u.role === 'coach' && u.invite_code === c.trim().toUpperCase());
      if (!coach) err('초대 코드를 찾을 수 없어요');
      all[uid()].coach_id = coach.id; write('g9.users', all); return coach.name;
    },
    async removeMember(sid) { const all = users(); if (all[sid] && all[sid].coach_id === uid()) { all[sid].coach_id = null; write('g9.users', all); } },
    async coachOverview(t) { return Object.values(users()).filter(u => u.coach_id === uid()).map(u => coachRow(u, read('g9.planner.' + u.id, {}), t)); },
    async coachStudent(sid, t) { return coachDetail(read('g9.planner.' + sid, {}), t); },
    async notes(sid) { return read('g9.notes', []).filter(n => n.student_id === sid && (n.shared || n.author_id === uid())); },
    async addNote(sid, body, shared) { write('g9.notes', [{ id: Date.now(), student_id: sid, author_id: uid(), author_name: users()[uid()].name, body, shared: !!shared, created_at: new Date().toISOString() }, ...read('g9.notes', [])]); },
    async editNote(id, body, shared) { write('g9.notes', read('g9.notes', []).map(n => n.id === id ? { ...n, body, shared: !!shared } : n)); },
    async removeNote(id) { write('g9.notes', read('g9.notes', []).filter(n => n.id !== id)); },
    async profile(id) { const u = users()[id]; if (!u) err('회원을 찾을 수 없어요'); return pub(u); },
    async loadPlanner(sid) { return read('g9.planner.' + sid, {}); },
    async logActivity() {},
    async sendFeedback(msg, page, device) { const u = users()[uid()] || {}; const all = read('g9.feedback', []); all.unshift({ id: Date.now(), user_id: uid(), name: u.name, login_id: u.login_id, role: u.role, page, device, message: msg.trim(), checked: false, created_at: new Date().toISOString() }); write('g9.feedback', all); },
    async adminFeedback() { return read('g9.feedback', []); },
    async adminFeedbackUpdate(fid, chk, del) { const all = read('g9.feedback', []); write('g9.feedback', del ? all.filter(f => f.id !== fid) : all.map(f => f.id === fid ? { ...f, checked: !!chk } : f)); },
    async adminFeedbackReply(fid, txt) { const t = String(txt || '').trim(); const u = users()[uid()] || {}; const all = read('g9.feedback', []);
      write('g9.feedback', all.map(f => f.id === fid ? { ...f, reply: t, replied_at: t ? new Date().toISOString() : null, replied_by: t ? u.name || '' : '', reply_seen: false, checked: t ? true : f.checked } : f)); },
    async myFeedback() { const me = uid(); return read('g9.feedback', []).filter(f => f.user_id === me).slice(0, 50); },
    async myFeedbackSeen() { const me = uid(); write('g9.feedback', read('g9.feedback', []).map(f => f.user_id === me && f.reply ? { ...f, reply_seen: true } : f)); },
    async adminAccounts() { err('관리자 페이지는 서버 연결 후에 쓸 수 있어요'); },
    async adminOverview() { err('관리자 페이지는 서버 연결 후에 쓸 수 있어요'); },
    async adminList() { err('관리자 페이지는 서버 연결 후에 쓸 수 있어요'); }, async adminCoachOptions() { return []; }, async adminKnownLogins() { return []; },
    async adminActivity() { return []; }, async adminCodes() { return []; },
    async adminAddCode() { err('체험 모드'); }, async adminDeleteCode() { err('체험 모드'); },
    async adminUpdateUser() { err('체험 모드'); }, async adminUserAction() { err('체험 모드'); },
    async patchPlanner(sid, patch) {
      write('g9.planner.' + sid, { ...read('g9.planner.' + sid, {}), ...patch });
      if (bc) bc.postMessage({ t: 'planner', sid, cid: clientId, patch });
    },
    subscribePlanner(sid, me, onRemote, onPresence) {
      if (!bc) return () => {};
      const peers = new Map();
      const emit = () => onPresence([...peers.values()]);
      const ping = t => bc.postMessage({ t, sid, cid: clientId, who: { uid: me.id, name: me.name, role: me.role } });
      const h = e => { const m = e.data; if (m.sid !== sid || m.cid === clientId) return;
        if (m.t === 'planner') onRemote(m.patch);
        if (m.t === 'hello' || m.t === 'here') { if (m.who.uid !== me.id) { peers.set(m.cid, m.who); emit(); } if (m.t === 'hello') ping('here'); }
        if (m.t === 'bye') { peers.delete(m.cid); emit(); } };
      bc.addEventListener('message', h); ping('hello');
      const bye = () => ping('bye'); window.addEventListener('beforeunload', bye);
      return () => { ping('bye'); bc.removeEventListener('message', h); window.removeEventListener('beforeunload', bye); };
    },
    async patchPlan(sid, patch) {
      const data = applyPlan(read('g9.planner.' + sid, {}), patch);
      write('g9.planner.' + sid, data);
      if (bc) bc.postMessage({ t: 'planner', sid, cid: 'wb', patch: data });
    },
    subscribePlan(sid, onData) {
      if (!bc) return () => {};
      const h = e => { if (e.data.t === 'planner' && e.data.sid === sid) onData(read('g9.planner.' + sid, {})); };
      bc.addEventListener('message', h); return () => bc.removeEventListener('message', h);
    },
    async loadWorkbook(sid) { return read('g9.workbook.' + sid, {}); },
    async patchWorkbook(sid, patch) {
      const all = read('g9.workbook.' + sid, {}), rows = {};
      for (const k in patch) { const r = { ...all[k], ...patch[k].set }; patch[k].del.forEach(f => delete r[f]); all[k] = rows[k] = r; }
      write('g9.workbook.' + sid, all);
      if (bc) bc.postMessage({ t: 'workbook', sid, rows });
    },
    subscribeWorkbook(sid, onRows) {
      if (!bc) return () => {};
      const h = e => { if (e.data.t === 'workbook' && e.data.sid === sid) onRows(e.data.rows); };
      bc.addEventListener('message', h); return () => bc.removeEventListener('message', h);
    }
  };
}

export const api = mode === 'supabase' ? supabaseBackend() : demoBackend();
