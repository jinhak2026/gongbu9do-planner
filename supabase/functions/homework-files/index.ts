// 과제 파일: 관리자가 연결한 구글 드라이브에 올리고 받기
// 배포할 때 Verify JWT 를 끔 (구글이 돌아오는 주소에는 로그인 정보가 없음. 나머지 요청은 아래에서 직접 로그인 확인)
// Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://jinhak2026.github.io';
const HOME = SITE + '/gongbu9do-planner/#/admin';
const MAX = 20 * 1024 * 1024, PER_DAY = 100;
const SCOPE = 'https://www.googleapis.com/auth/drive.file'; // 이 앱이 만든 파일만 볼 수 있는 권한
const ROOT = '공부9도 과제';
const API = 'https://www.googleapis.com/drive/v3/files';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
class Fail extends Error { constructor(m: string, public status = 400) { super(m); } }

const URL_ = Deno.env.get('SUPABASE_URL')!;
const BACK = URL_ + '/functions/v1/homework-files';
const pick = (one: string, many: string) => {
  const v = Deno.env.get(one); if (v) return v;
  try { return String(Object.values(JSON.parse(Deno.env.get(many) || '{}'))[0] || ''); } catch (_) { return ''; }
};
const admin = () => createClient(URL_, pick('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS'), { auth: { persistSession: false } });
const db = admin();
const conf = async (key: string) => { const { data, error } = await db.from('homework_drive').select('value').eq('key', key).maybeSingle(); if (error) throw error; return data?.value; };
const setConf = async (key: string, value: unknown) => { const { error } = await db.from('homework_drive').upsert({ key, value }); if (error) throw error; };

let tok = { v: '', until: 0, of: '' };
async function google(body: Record<string, string>) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    body: new URLSearchParams({ client_id: Deno.env.get('GOOGLE_CLIENT_ID') || '', client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET') || '', ...body }) });
  const d = await r.json(); if (!r.ok) { console.error('google token', d.error); throw new Fail('파일 저장소 연결이 끊겼어요. 관리자에게 알려 주세요.', 503); }
  return d;
}
async function access() {
  const refresh = (await conf('token'))?.refresh; if (!refresh) throw new Fail('파일 저장소가 아직 연결되지 않았어요.', 503);
  if (tok.v && tok.of === refresh && Date.now() < tok.until) return tok.v;
  const d = await google({ grant_type: 'refresh_token', refresh_token: refresh });
  tok = { v: d.access_token, until: Date.now() + (d.expires_in - 120) * 1000, of: refresh };
  return tok.v;
}
async function drive(url: string, init: RequestInit = {}) {
  return await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + await access() } });
}

// '공부9도 과제' 아래 '2026-12' 처럼 달마다 폴더 하나
const seen = new Map<string, { id: string; at: number }>();
async function folder(key: string, name: string, parent?: string): Promise<string> {
  const m = seen.get(key); if (m && Date.now() - m.at < 600e3) return m.id;
  let id = await conf(key) as string | undefined;
  if (id) { const r = await drive(`${API}/${id}?fields=trashed`); if (r.status === 404 || (r.ok && (await r.json()).trashed)) id = undefined; else if (!r.ok) throw new Fail('드라이브 폴더를 열지 못했어요', 502); }
  if (!id) {
    const r = await drive(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', ...(parent ? { parents: [parent] } : {}) }) });
    if (!r.ok) { console.error('folder', r.status, await r.text()); throw new Fail('드라이브 폴더를 만들지 못했어요', 502); }
    id = (await r.json()).id as string; await setConf(key, id);
  }
  seen.set(key, { id, at: Date.now() }); return id;
}

// 구글에서 돌아옴: 관리자가 '연결' 을 눌러 만든 확인값(state)이 맞을 때만 저장
async function back(url: URL) {
  const go = (r: string) => new Response(null, { status: 302, headers: { Location: HOME + '/drive-' + r } });
  const st = await conf('state'), code = url.searchParams.get('code');
  if (!code || !st?.v || st.v !== url.searchParams.get('state') || Date.now() > st.until) return go('fail');
  await db.from('homework_drive').delete().eq('key', 'state');
  try {
    const d = await google({ grant_type: 'authorization_code', code, redirect_uri: BACK });
    if (!d.refresh_token || !String(d.scope).includes(SCOPE)) return go('fail');
    await db.from('homework_drive').delete().like('key', 'folder%'); seen.clear();
    await setConf('token', { refresh: d.refresh_token, at: new Date().toISOString() });
    return go('ok');
  } catch (_) { return go('fail'); }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    if (req.method === 'GET') return await back(new URL(req.url));
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u, error: ue } = await db.auth.getUser(token);
    if (ue || !u.user) throw new Fail('다시 로그인해 주세요', 401);
    const uid = u.user.id, b = await req.json();

    if (b.action === 'connect' || b.action === 'status') {
      const { data: me } = await db.from('profiles').select('is_admin').eq('id', uid).single();
      if (!me?.is_admin) throw new Fail('관리자만 할 수 있어요', 403);
      if (b.action === 'status') {
        if (!Deno.env.get('GOOGLE_CLIENT_ID') || !Deno.env.get('GOOGLE_CLIENT_SECRET')) return json({ state: 'nokey' });
        if (!await conf('token')) return json({ state: 'off' });
        try {
          const r = await drive('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)');
          if (!r.ok) return json({ state: 'broken' });
          const d = await r.json(); return json({ state: 'on', email: d.user?.emailAddress, limit: d.storageQuota?.limit, usage: d.storageQuota?.usage });
        } catch (_) { return json({ state: 'broken' }); }
      }
      const v = crypto.randomUUID() + crypto.randomUUID(); await setConf('state', { v, until: Date.now() + 600e3 });
      return json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: Deno.env.get('GOOGLE_CLIENT_ID') || '', redirect_uri: BACK,
        response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent select_account', state: v }) });
    }

    // 올리기 1: 드라이브에 빈자리를 만들고, 브라우저가 파일을 바로 보낼 주소를 돌려줌
    if (b.action === 'start') {
      const size = Number(b.size), type = /^[\w.+-]+\/[\w.+-]+$/.test(b.type || '') ? b.type : 'application/octet-stream';
      const name = String(b.name || '').replace(/[\\/\x00-\x1f]/g, ' ').trim().slice(-150) || '파일';
      if (!(size > 0) || size > MAX) throw new Fail('파일은 한 개 20MB까지 올릴 수 있어요');
      const { data: p } = await db.from('profiles').select('name').eq('id', uid).single(); if (!p) throw new Fail('계정을 찾을 수 없어요', 403);
      const { count } = await db.from('homework_files').select('id', { count: 'exact', head: true }).eq('owner_id', uid).gt('created_at', new Date(Date.now() - 864e5).toISOString());
      if ((count || 0) >= PER_DAY) throw new Fail('하루에 올릴 수 있는 파일 수를 넘었어요. 내일 다시 해 주세요.', 429);
      const month = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
      const dir = await folder('folder:' + month, month, await folder('folder', ROOT));
      const gi = await drive(API + '/generateIds?count=1&space=drive&type=files'); if (!gi.ok) throw new Fail('드라이브에 연결하지 못했어요', 502);
      const drive_id = (await gi.json()).ids[0];
      const r = await drive('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', { method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size), Origin: SITE },
        body: JSON.stringify({ id: drive_id, name: (p.name ? p.name + '_' : '') + name, parents: [dir] }) });
      const to = r.headers.get('Location');
      if (!r.ok || !to) { const t = await r.text(); console.error('start', r.status, t); throw new Fail(/storageQuota/.test(t) ? '파일 저장소가 가득 찼어요. 관리자에게 알려 주세요.' : '드라이브에 올리지 못했어요', 502); }
      const { data: f, error } = await db.from('homework_files').insert({ owner_id: uid, drive_id, name, size, type }).select('id').single(); if (error) throw error;
      return json({ id: f.id, to });
    }
    // 올리기 2: 드라이브에 정말 들어갔는지 확인
    if (b.action === 'finish') {
      const { data: f } = await db.from('homework_files').select('id, drive_id, size').eq('id', b.id).eq('owner_id', uid).maybeSingle(); if (!f) throw new Fail('파일을 찾을 수 없어요', 404);
      const r = await drive(`${API}/${f.drive_id}?fields=size`); if (!r.ok) throw new Fail('파일이 다 올라가지 않았어요. 다시 해 주세요.');
      const size = Number((await r.json()).size);
      if (size !== Number(f.size)) throw new Fail('파일이 다 올라가지 않았어요. 다시 해 주세요.');
      const { error } = await db.from('homework_files').update({ ready: true }).eq('id', f.id); if (error) throw error;
      return json({ ok: true });
    }
    // 받기: 볼 수 있는 사람인지는 보낸 사람 권한으로 homework_file 이 확인
    if (b.action === 'get') {
      const mine = createClient(URL_, pick('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS'), { auth: { persistSession: false }, global: { headers: { Authorization: 'Bearer ' + token } } });
      const { data: f, error } = await mine.rpc('homework_file', { fid: b.id }); if (error) throw new Fail(error.message, 403);
      const r = await drive(`${API}/${f.drive_id}?alt=media`); if (!r.ok) throw new Fail(r.status === 404 ? '드라이브에서 지워진 파일이에요' : '파일을 받지 못했어요', r.status === 404 ? 404 : 502);
      return new Response(r.body, { headers: { ...cors, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store' } });
    }
    throw new Fail('알 수 없는 요청이에요');
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e); return json({ error: '서버에서 문제가 생겼어요. 잠시 후 다시 해 주세요.' }, 500);
  }
});
