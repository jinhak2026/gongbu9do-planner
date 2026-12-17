-- 공부9도 명단으로 계정 미리 만들기 (가입 없이, 명단에 있는 사람만 로그인)
-- admin_account.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)

alter table public.profiles add column if not exists must_change_pw boolean not null default false;
alter table public.profiles add column if not exists terminated boolean not null default false;
alter table public.profiles add column if not exists terminated_at timestamptz;

-- 명단 반영 (관리자만). rows: [{id, name, role: 'coach'|'student', coach: 코치 사번, terminated}]
-- 새 계정: 비밀번호 = 아이디, 첫 로그인 때 재설정. 기존 계정: 이름·담당 코치·해지 여부만 갱신 (비밀번호 그대로)
create or replace function public.admin_import(rows jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  r jsonb; lid text; em text; uid uuid; cid uuid; rl text; term boolean; existed boolean;
  n_new int := 0; n_upd int := 0; n_skip int := 0;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  for r in select * from jsonb_array_elements(rows) loop
    lid := lower(trim(r->>'id')); rl := r->>'role'; term := coalesce((r->>'terminated')::boolean, false);
    if lid !~ '^[a-z0-9._-]{3,30}$' or rl not in ('coach', 'student') then n_skip := n_skip + 1; continue; end if;
    em := lid || '@example.com';
    select id into uid from auth.users where email = em;
    existed := uid is not null;
    if not existed then
      uid := gen_random_uuid();
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change)
      values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em,
        crypt(lid, gen_salt('bf', 6)), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
      insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true),
        'email', now(), now(), now());
    end if;
    cid := null;
    if rl = 'student' then select id into cid from profiles where role = 'coach' and login_id = r->>'coach'; end if;
    if exists (select 1 from profiles where id = uid) then
      update profiles set name = coalesce(nullif(trim(r->>'name'), ''), name),
        coach_id = case when rl = 'student' and not term and cid is not null then cid else coach_id end,
        terminated = case when rl = 'student' then term else terminated end,
        terminated_at = case when rl = 'student' and term then coalesce(terminated_at, now()) when rl = 'student' then null else terminated_at end
      where id = uid and role = rl;
      if found then n_upd := n_upd + 1; else n_skip := n_skip + 1; end if;
    else
      insert into profiles (id, role, name, login_id, coach_id, invite_code, must_change_pw, terminated, terminated_at)
      values (uid, rl, trim(coalesce(r->>'name', '')), lid, cid, case when rl = 'coach' then lid end, true,
        rl = 'student' and term, case when rl = 'student' and term then now() end);
      if existed then n_upd := n_upd + 1; else n_new := n_new + 1; end if;
    end if;
    if rl = 'student' then insert into planners (student_id) values (uid) on conflict do nothing; end if;
  end loop;
  return jsonb_build_object('new', n_new, 'updated', n_upd, 'skipped', n_skip);
end $$;

-- 비밀번호를 아이디로 초기화 (관리자만) → 다음 로그인 때 재설정
create or replace function public.admin_reset_pw(uid uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare lid text;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  select login_id into lid from profiles where id = uid and role in ('coach', 'student');
  if lid is null then raise exception '계정을 찾을 수 없어요'; end if;
  update auth.users set encrypted_password = crypt(lid, gen_salt('bf', 6)), updated_at = now() where id = uid;
  update profiles set must_change_pw = true where id = uid;
end $$;

-- 첫 로그인 비밀번호 재설정 끝
create or replace function public.finish_pw_change() returns void
language sql security definer set search_path = public as $$
  update profiles set must_change_pw = false where id = auth.uid();
$$;

-- 전체 계정 (관리자 페이지용): 해지·첫 로그인 여부 포함
create or replace function public.admin_accounts() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'role', p.role, 'name', p.name, 'login_id', p.login_id, 'school', p.school,
      'coach_id', p.coach_id, 'invite_code', p.invite_code, 'is_admin', p.is_admin,
      'must_change_pw', p.must_change_pw, 'terminated', p.terminated, 'terminated_at', p.terminated_at,
      'created_at', p.created_at, 'last_seen', p.last_seen,
      'data', coalesce(pl.data, '{}'::jsonb), 'updated_at', pl.updated_at) order by p.created_at)
    from profiles p left join planners pl on pl.student_id = p.id), '[]'::jsonb);
end $$;

revoke execute on function public.admin_import(jsonb), public.admin_reset_pw(uuid), public.finish_pw_change() from public, anon;
grant execute on function public.admin_import(jsonb), public.admin_reset_pw(uuid), public.finish_pw_change() to authenticated;
