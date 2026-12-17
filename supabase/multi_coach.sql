-- 회원 한 명을 여러 코치가 함께 관리 + 명단 반영 규칙 보완
-- roster.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)

-- 1. 회원-코치 연결 (profiles.coach_id 는 대표 코치, 여기엔 함께 관리하는 코치 전부)
create table if not exists public.coach_links (
  student_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  primary key (student_id, coach_id)
);
create index if not exists coach_links_coach on public.coach_links (coach_id);
alter table public.coach_links enable row level security;
grant select on public.coach_links to authenticated;
drop policy if exists "links read" on public.coach_links;
create policy "links read" on public.coach_links for select to authenticated
  using (coach_id = auth.uid() or student_id = auth.uid() or public.is_admin());
insert into public.coach_links (student_id, coach_id)
  select id, coach_id from public.profiles where role = 'student' and coach_id is not null on conflict do nothing;

-- 2. 권한: 연결된 코치 누구나 플래너를 보고 고칠 수 있게
create or replace function public.is_my_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = sid and coach_id = auth.uid())
      or exists (select 1 from coach_links where student_id = sid and coach_id = auth.uid())
      or public.is_admin();
$$;
create or replace function public.is_my_coach(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and coach_id = cid)
      or exists (select 1 from coach_links where student_id = auth.uid() and coach_id = cid);
$$;

-- 3. 코치가 목록에서 빼기: 내 연결만 끊음 (다른 코치는 그대로)
create or replace function public.remove_member(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from coach_links where student_id = sid and coach_id = auth.uid();
  update profiles set coach_id = (select coach_id from coach_links where student_id = sid limit 1)
    where id = sid and coach_id = auth.uid();
end $$;

-- 4. 명단 반영: 코치 여러 명 연결, 이미 해지 상태인 회원은 새로 만들지 않음
--    rows: [{id, name, role, coach: 대표 코치ID, coaches: [코치ID...], terminated}]
create or replace function public.admin_import(rows jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  r jsonb; lid text; em text; uid uuid; cid uuid; rl text; term boolean; existed boolean; sab text;
  n_new int := 0; n_upd int := 0; n_skip int := 0; n_term int := 0;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  for r in select * from jsonb_array_elements(rows) loop
    lid := lower(trim(r->>'id')); rl := r->>'role'; term := coalesce((r->>'terminated')::boolean, false);
    if lid !~ '^[a-z0-9._-]{3,30}$' or rl not in ('coach', 'student') then n_skip := n_skip + 1; continue; end if;
    em := lid || '@example.com';
    select id into uid from auth.users where email = em;
    existed := uid is not null;
    if rl = 'student' and term and not exists (select 1 from profiles where id = uid) then n_term := n_term + 1; continue; end if;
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
      if found then n_upd := n_upd + 1; else n_skip := n_skip + 1; continue; end if;
    else
      insert into profiles (id, role, name, login_id, coach_id, invite_code, must_change_pw, terminated, terminated_at)
      values (uid, rl, trim(coalesce(r->>'name', '')), lid, cid, case when rl = 'coach' then lid end, true, false, null);
      if existed then n_upd := n_upd + 1; else n_new := n_new + 1; end if;
    end if;
    if rl = 'student' then
      insert into planners (student_id) values (uid) on conflict do nothing;
      if not term then  -- 명단의 코치들로 연결을 맞춤
        delete from coach_links where student_id = uid
          and coach_id not in (select p.id from profiles p where p.role = 'coach'
            and p.login_id in (select jsonb_array_elements_text(coalesce(r->'coaches', jsonb_build_array(r->>'coach')))));
        for sab in select jsonb_array_elements_text(coalesce(r->'coaches', jsonb_build_array(r->>'coach'))) loop
          insert into coach_links (student_id, coach_id)
            select uid, p.id from profiles p where p.role = 'coach' and p.login_id = sab on conflict do nothing;
        end loop;
      end if;
    end if;
  end loop;
  return jsonb_build_object('new', n_new, 'updated', n_upd, 'skipped', n_skip, 'terminated_skipped', n_term);
end $$;

-- 5. 관리자 페이지용: 연결된 코치 목록 포함
create or replace function public.admin_accounts() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'role', p.role, 'name', p.name, 'login_id', p.login_id, 'school', p.school,
      'coach_id', p.coach_id, 'invite_code', p.invite_code, 'is_admin', p.is_admin,
      'coaches', coalesce((select jsonb_agg(l.coach_id) from coach_links l where l.student_id = p.id), '[]'::jsonb),
      'must_change_pw', p.must_change_pw, 'terminated', p.terminated, 'terminated_at', p.terminated_at,
      'created_at', p.created_at, 'last_seen', p.last_seen,
      'data', coalesce(pl.data, '{}'::jsonb), 'updated_at', pl.updated_at) order by p.created_at)
    from profiles p left join planners pl on pl.student_id = p.id), '[]'::jsonb);
end $$;

-- 6. 관리자가 대표 코치를 바꾸면 연결에도 추가
create or replace function public.admin_update_user(uid uuid, patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare target profiles;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  select * into target from profiles where id = uid;
  if target.id is null then raise exception '계정을 찾을 수 없어요'; end if;
  if patch ? 'name' then update profiles set name = trim(patch->>'name') where id = uid; end if;
  if patch ? 'school' then update profiles set school = trim(patch->>'school') where id = uid; end if;
  if patch ? 'coach_id' and target.role = 'student' then
    if patch->>'coach_id' is not null and not exists (select 1 from profiles where id = (patch->>'coach_id')::uuid and role = 'coach') then
      raise exception '코치를 찾을 수 없어요'; end if;
    update profiles set coach_id = (patch->>'coach_id')::uuid where id = uid;
    if patch->>'coach_id' is not null then
      insert into coach_links (student_id, coach_id) values (uid, (patch->>'coach_id')::uuid) on conflict do nothing;
    end if;
  end if;
end $$;
