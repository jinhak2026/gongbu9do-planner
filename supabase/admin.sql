-- 관리자 페이지용: 관리자 권한, 접속·사용 기록, 관리자 전용 함수
-- schema.sql, coach_ids.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)

alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists last_seen timestamptz;
alter table public.coach_codes add column if not exists is_admin boolean not null default false;

-- 하루 단위 사용 기록 (접속 visit, 사진 업데이트 photo)
create table if not exists public.activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default ((now() at time zone 'Asia/Seoul')::date),
  kind text not null,
  n int not null default 1,
  primary key (user_id, day, kind)
);
alter table public.activity enable row level security;  -- 정책 없음: 아래 함수로만 읽고 씀

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

-- 관리자는 모든 학생 플래너를 보고 고칠 수 있게
create or replace function public.is_my_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = sid and coach_id = auth.uid()) or public.is_admin();
$$;

create or replace function public.log_activity(k text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or k not in ('visit', 'photo') then return; end if;
  insert into activity (user_id, kind) values (auth.uid(), k)
  on conflict (user_id, day, kind) do update set n = activity.n + 1;
  if k = 'visit' then update profiles set last_seen = now() where id = auth.uid(); end if;
end $$;

-- 가입: 관리자용으로 등록된 코치ID로 가입하면 관리자 권한도 받음
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'student');
  c text := upper(trim(coalesce(new.raw_user_meta_data->>'invite', '')));
  real_code text;
  adm boolean := false;
  cid uuid;
begin
  if r not in ('student', 'coach') then r := 'student'; end if;
  if r = 'coach' then
    select code, is_admin into real_code, adm from coach_codes where upper(code) = c and used_by is null;
    if real_code is null then raise exception '등록되지 않았거나 이미 쓰인 코치ID'; end if;
  else
    select id into cid from profiles where role = 'coach' and upper(invite_code) = c;
    if cid is null then raise exception '코치ID를 찾을 수 없음'; end if;
  end if;
  insert into profiles (id, role, name, login_id, school, coach_id, invite_code, is_admin)
  values (new.id, r, coalesce(new.raw_user_meta_data->>'name', ''), nullif(new.raw_user_meta_data->>'login_id', ''),
          coalesce(new.raw_user_meta_data->>'school', ''), cid, real_code, coalesce(adm, false));
  if r = 'coach' then
    update coach_codes set used_by = new.id where code = real_code;
  else
    insert into planners (student_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

-- 전체 계정 + 플래너 (관리자만)
create or replace function public.admin_accounts() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'role', p.role, 'name', p.name, 'login_id', p.login_id, 'school', p.school,
      'coach_id', p.coach_id, 'invite_code', p.invite_code, 'is_admin', p.is_admin,
      'created_at', p.created_at, 'last_seen', p.last_seen,
      'data', coalesce(pl.data, '{}'::jsonb), 'updated_at', pl.updated_at) order by p.created_at)
    from profiles p left join planners pl on pl.student_id = p.id), '[]'::jsonb);
end $$;

create or replace function public.admin_activity(days int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('user_id', user_id, 'day', day, 'kind', kind, 'n', n))
    from activity where day > ((now() at time zone 'Asia/Seoul')::date - days)), '[]'::jsonb);
end $$;

create or replace function public.admin_codes() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('code', c.code, 'note', c.note, 'is_admin', c.is_admin,
      'used_by', c.used_by, 'used_name', p.name, 'used_login', p.login_id, 'created_at', c.created_at) order by c.created_at desc)
    from coach_codes c left join profiles p on p.id = c.used_by), '[]'::jsonb);
end $$;

create or replace function public.admin_add_code(code text, note text, admin boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(coalesce(code, '')));
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  if c !~ '^[A-Z0-9_-]{3,20}$' then raise exception '코치ID는 영문·숫자 3~20자로 해 주세요'; end if;
  if exists (select 1 from coach_codes where upper(coach_codes.code) = c)
     or exists (select 1 from profiles where upper(invite_code) = c) then raise exception '이미 있는 코치ID예요'; end if;
  insert into coach_codes (code, note, is_admin) values (c, coalesce(note, ''), coalesce(admin, false));
end $$;

create or replace function public.admin_delete_code(code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  if exists (select 1 from coach_codes where coach_codes.code = admin_delete_code.code and used_by is not null) then
    raise exception '이미 가입에 쓰인 코치ID는 지울 수 없어요 (코치 계정을 먼저 정리해 주세요)'; end if;
  delete from coach_codes where coach_codes.code = admin_delete_code.code;
end $$;

-- 계정 정보 고치기: name, school, coach_id(학생), is_admin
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
  end if;
  if patch ? 'is_admin' then
    if uid = auth.uid() and not (patch->>'is_admin')::boolean then raise exception '내 관리자 권한은 스스로 뺄 수 없어요'; end if;
    update profiles set is_admin = (patch->>'is_admin')::boolean where id = uid;
  end if;
end $$;

revoke execute on function public.admin_accounts(), public.admin_activity(int), public.admin_codes(),
  public.admin_add_code(text, text, boolean), public.admin_delete_code(text), public.admin_update_user(uuid, jsonb),
  public.log_activity(text), public.is_admin() from public, anon;
grant execute on function public.admin_accounts(), public.admin_activity(int), public.admin_codes(),
  public.admin_add_code(text, text, boolean), public.admin_delete_code(text), public.admin_update_user(uuid, jsonb),
  public.log_activity(text), public.is_admin() to authenticated;

-- 테스트용 관리자: testcoach2
update public.profiles set is_admin = true where login_id = 'testcoach2';

-- 권한: 관리자 > 코치 > 회원. 회원은 스스로 담당 코치를 바꿀 수 없음 (관리자 페이지에서만)
revoke execute on function public.join_coach(text) from public, anon, authenticated;
