// 관리자 전용: 비밀번호 재설정, 계정 삭제 (서비스 키가 필요한 일이라 서버 함수로 처리)
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    let secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!secret) { try { secret = String(Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] || ''); } catch (_) { /* */ } }
    if (!secret) return json({ error: '서버 키를 찾지 못했어요' }, 500);
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false } });
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u, error: ue } = await sb.auth.getUser(token);
    if (ue || !u.user) return json({ error: '다시 로그인해 주세요' }, 401);
    const { data: me } = await sb.from('profiles').select('is_admin').eq('id', u.user.id).single();
    if (!me?.is_admin) return json({ error: '관리자만 할 수 있어요' }, 403);

    const { action, uid, password } = await req.json();
    if (!uid) return json({ error: '대상 계정이 없어요' }, 400);
    if (action === 'reset_password') {
      if (!password || String(password).length < 6) return json({ error: '비밀번호는 6자 이상으로 해 주세요' }, 400);
      const { error } = await sb.auth.admin.updateUserById(uid, { password: String(password) });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    if (action === 'delete_user') {
      if (uid === u.user.id) return json({ error: '내 계정은 여기서 지울 수 없어요' }, 400);
      const { error } = await sb.auth.admin.deleteUser(uid);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    return json({ error: '알 수 없는 요청이에요' }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
