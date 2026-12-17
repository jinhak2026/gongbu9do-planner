-- 관리자 전용 계정 (코치와 분리)
-- admin.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)
--
-- 관리자 계정 만드는 법
-- 1) Supabase > Authentication > Users > Add user > Create new user
--    Email: 관리자 이메일 (로그인 아이디로 그대로 씀)
--    Password: 원하는 비밀번호, Auto Confirm User 체크
-- 2) 이 파일 전체를 SQL Editor 에서 Run
-- 다른 이메일로 만들었으면 맨 아래 두 곳의 이메일을 바꿔 주세요.

-- 1. 계정 구분에 '관리자' 추가
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student', 'coach', 'admin'));

-- 2. 가입으로는 관리자가 될 수 없게: 코치ID의 관리자 표시 제거
update public.coach_codes set is_admin = false where is_admin;

-- 3. 가입 처리: 관리자 권한은 주지 않음.
--    Supabase 화면에서 직접 만든 계정(가입 정보 없음)은 프로필을 만들지 않고 넘어감 → 아래 4번에서 관리자로 등록
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := new.raw_user_meta_data->>'role';
  c text := upper(trim(coalesce(new.raw_user_meta_data->>'invite', '')));
  real_code text;
  cid uuid;
begin
  if r is null then return new; end if;
  if r not in ('student', 'coach') then r := 'student'; end if;
  if r = 'coach' then
    select code into real_code from coach_codes where upper(code) = c and used_by is null;
    if real_code is null then raise exception '등록되지 않았거나 이미 쓰인 코치ID'; end if;
  else
    select id into cid from profiles where role = 'coach' and upper(invite_code) = c;
    if cid is null then raise exception '코치ID를 찾을 수 없음'; end if;
  end if;
  insert into profiles (id, role, name, login_id, school, coach_id, invite_code, is_admin)
  values (new.id, r, coalesce(new.raw_user_meta_data->>'name', ''), nullif(new.raw_user_meta_data->>'login_id', ''),
          coalesce(new.raw_user_meta_data->>'school', ''), cid, real_code, false);
  if r = 'coach' then
    update coach_codes set used_by = new.id where code = real_code;
  else
    insert into planners (student_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

-- 4. 관리자 페이지에서 코치ID를 관리자용으로 만들 수 없게
create or replace function public.admin_add_code(code text, note text, admin boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(coalesce(code, '')));
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  if c !~ '^[A-Z0-9_-]{3,20}$' then raise exception '코치ID는 영문·숫자 3~20자로 해 주세요'; end if;
  if exists (select 1 from coach_codes where upper(coach_codes.code) = c)
     or exists (select 1 from profiles where upper(invite_code) = c) then raise exception '이미 있는 코치ID예요'; end if;
  insert into coach_codes (code, note, is_admin) values (c, coalesce(note, ''), false);
end $$;

-- 5. 계정 정보 고치기: 관리자 권한은 더 이상 여기서 주고받지 않음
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
end $$;

-- 6. 관리자 계정 등록, 코치 계정의 관리자 권한 정리
insert into public.profiles (id, role, name, login_id, is_admin)
select id, 'admin', '관리자', 'jinhak2023@gmail.com', true from auth.users where email = 'jinhak2023@gmail.com'
on conflict (id) do update set role = 'admin', is_admin = true, coach_id = null, invite_code = null;

update public.profiles set is_admin = false where role <> 'admin' and is_admin;

select login_id, role, is_admin from public.profiles where is_admin;  -- 관리자 계정 한 줄이 보이면 완료
