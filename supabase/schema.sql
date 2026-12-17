-- 공부9도 플래너 · Supabase 스키마
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하면 됩니다. (여러 번 실행해도 괜찮아요)

-- 회원 정보 (학생/코치)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'student' check (role in ('student', 'coach')),
  name text not null default '',
  login_id text unique,
  school text not null default '',
  coach_id uuid references public.profiles(id) on delete set null,
  invite_code text unique,
  created_at timestamptz not null default now()
);

-- 회원별 플래너 데이터 (할 일, 타임테이블, 일정, 성적 등)
create table if not exists public.planners (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  client_id text,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

-- 내가 이 학생의 담당 코치인지
create or replace function public.is_my_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = sid and coach_id = auth.uid());
$$;

-- 이 사람이 내 담당 코치인지
create or replace function public.is_my_coach(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and coach_id = cid);
$$;

grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.planners to authenticated;

alter table public.profiles enable row level security;
alter table public.planners enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_my_student(id) or public.is_my_coach(id));

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 본인이 바꿀 수 있는 칸은 이름·학교뿐 (역할·코치 연결은 아래 함수로만)
revoke update on public.profiles from authenticated, anon;
grant update (name, school) on public.profiles to authenticated;

drop policy if exists "planner read" on public.planners;
create policy "planner read" on public.planners for select to authenticated
  using (student_id = auth.uid() or public.is_my_student(student_id));

drop policy if exists "planner insert" on public.planners;
create policy "planner insert" on public.planners for insert to authenticated
  with check (student_id = auth.uid() or public.is_my_student(student_id));

drop policy if exists "planner update" on public.planners;
create policy "planner update" on public.planners for update to authenticated
  using (student_id = auth.uid() or public.is_my_student(student_id));

-- 가입하면 profiles 행과 (학생이면) 빈 플래너를 자동으로 만듦
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'student');
  code text := upper(nullif(trim(coalesce(new.raw_user_meta_data->>'invite', '')), ''));
  cid uuid;
begin
  if r not in ('student', 'coach') then r := 'student'; end if;
  if code is not null then
    select id into cid from profiles where invite_code = code and role = 'coach';
  end if;
  insert into profiles (id, role, name, login_id, school, coach_id, invite_code)
  values (
    new.id, r,
    coalesce(new.raw_user_meta_data->>'name', ''),
    nullif(new.raw_user_meta_data->>'login_id', ''),
    coalesce(new.raw_user_meta_data->>'school', ''),
    case when r = 'student' then cid end,
    case when r = 'coach' then upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)) end
  );
  if r = 'student' then
    insert into planners (student_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 학생: 코치 초대 코드로 연결
create or replace function public.join_coach(code text) returns text
language plpgsql security definer set search_path = public as $$
declare cid uuid; cname text;
begin
  select id, name into cid, cname from profiles where invite_code = upper(trim(code)) and role = 'coach';
  if cid is null then raise exception '초대 코드를 찾을 수 없어요'; end if;
  update profiles set coach_id = cid where id = auth.uid() and role = 'student';
  return cname;
end $$;

-- 코치: 담당 회원에서 빼기
create or replace function public.remove_member(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update profiles set coach_id = null where id = sid and coach_id = auth.uid();
end $$;

-- 플래너 일부만 덮어쓰기 (학생·코치가 동시에 다른 부분을 고쳐도 서로 안 지워지게)
create or replace function public.patch_planner(sid uuid, patch jsonb, cid text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (sid = auth.uid() or public.is_my_student(sid)) then
    raise exception 'not allowed';
  end if;
  insert into planners (student_id, data, client_id, updated_by, updated_at)
  values (sid, patch, cid, auth.uid(), now())
  on conflict (student_id) do update
    set data = planners.data || excluded.data, client_id = cid, updated_by = auth.uid(), updated_at = now();
end $$;

grant execute on function public.join_coach(text), public.remove_member(uuid), public.patch_planner(uuid, jsonb, text) to authenticated;

-- 실시간 동기화
do $$ begin
  alter publication supabase_realtime add table public.planners;
exception when duplicate_object then null; end $$;
