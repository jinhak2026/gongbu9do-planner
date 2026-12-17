-- 코치ID 등록제: 등록된 코치ID가 있어야 코치로 가입할 수 있고, 학생은 담당 코치의 코치ID로 가입해요.
-- 코치ID 추가: insert into public.coach_codes (code, note) values ('코치ID', '코치 이름 등 메모');

create table if not exists public.coach_codes (
  code text primary key,
  note text not null default '',
  used_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists coach_codes_upper on public.coach_codes (upper(code));
alter table public.coach_codes enable row level security;  -- 정책 없음: 앱에서는 직접 못 읽고, 아래 함수로만 확인

-- 가입 전에 코드가 맞는지 확인 (로그인 전에도 호출 가능)
create or replace function public.check_code(code text, as_role text) returns text
language plpgsql stable security definer set search_path = public as $$
declare c text := upper(trim(coalesce(code, '')));
begin
  if c = '' then return '코치ID를 넣어 주세요'; end if;
  if as_role = 'coach' then
    if not exists (select 1 from coach_codes where upper(coach_codes.code) = c) then return '등록되지 않은 코치ID예요'; end if;
    if exists (select 1 from coach_codes where upper(coach_codes.code) = c and used_by is not null) then return '이미 가입에 쓰인 코치ID예요'; end if;
  else
    if not exists (select 1 from profiles where role = 'coach' and upper(invite_code) = c) then return '코치ID를 찾을 수 없어요. 담당 선생님께 확인해 주세요'; end if;
  end if;
  return 'ok';
end $$;
grant execute on function public.check_code(text, text) to anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'student');
  c text := upper(trim(coalesce(new.raw_user_meta_data->>'invite', '')));
  real_code text;
  cid uuid;
begin
  if r not in ('student', 'coach') then r := 'student'; end if;
  if r = 'coach' then
    select code into real_code from coach_codes where upper(code) = c and used_by is null;
    if real_code is null then raise exception '등록되지 않았거나 이미 쓰인 코치ID'; end if;
  else
    select id into cid from profiles where role = 'coach' and upper(invite_code) = c;
    if cid is null then raise exception '코치ID를 찾을 수 없음'; end if;
  end if;
  insert into profiles (id, role, name, login_id, school, coach_id, invite_code)
  values (
    new.id, r,
    coalesce(new.raw_user_meta_data->>'name', ''),
    nullif(new.raw_user_meta_data->>'login_id', ''),
    coalesce(new.raw_user_meta_data->>'school', ''),
    cid, real_code
  );
  if r = 'coach' then
    update coach_codes set used_by = new.id where code = real_code;
  else
    insert into planners (student_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

create or replace function public.join_coach(code text) returns text
language plpgsql security definer set search_path = public as $$
declare cid uuid; cname text;
begin
  select id, name into cid, cname from profiles where upper(invite_code) = upper(trim(code)) and role = 'coach';
  if cid is null then raise exception '코치ID를 찾을 수 없어요'; end if;
  update profiles set coach_id = cid where id = auth.uid() and role = 'student';
  return cname;
end $$;
