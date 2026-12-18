-- 관리자 페이지를 회원 수천 명에도 가볍게: 플래너 기록 전체를 내려보내지 않고 서버에서 계산한 결과만 보냄

-- 사용현황: 계정·접속 숫자만 (플래너 기록은 읽지 않음)
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Seoul')::date; res jsonb;
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  with vis as materialized (select day, user_id from activity where kind = 'visit' and day > today - 30),
  ks as (select today - i d from generate_series(0, 13) i),
  vday as (select day, count(distinct user_id) v from vis where day > today - 14 group by day)
  select jsonb_build_object(
    'students', (select count(*) from profiles where role = 'student' and not coalesce(terminated, false)),
    'terminated', (select count(*) from profiles where role = 'student' and coalesce(terminated, false)),
    'coaches', (select count(*) from profiles where role = 'coach' and not coalesce(is_admin, false)),
    'newWeek', (select count(*) from profiles where (created_at at time zone 'Asia/Seoul')::date > today - 7),
    'neverIn', (select count(*) from profiles where role = 'student' and not coalesce(terminated, false) and coalesce(must_change_pw, false)),
    'visitToday', (select count(distinct user_id) from vis where day = today),
    'visitWeek', (select count(distinct user_id) from vis where day > today - 7),
    'visitMonth', (select count(distinct user_id) from vis),
    'series', (select jsonb_agg(jsonb_build_object('k', to_char(ks.d, 'YYYY-MM-DD'), 'v', coalesce(vday.v, 0)) order by ks.d)
        from ks left join vday on vday.day = ks.d)
  ) into res;
  return res;
end $$;

drop function if exists public.admin_coach_stats();
drop function if exists public._admin_days();

-- 회원·코치 목록: 검색 + 페이지 나눔
drop function if exists public.admin_list(text, text, int, int);
create or replace function public.admin_list(rl text, q text, off int, lim int, srt text default 'name', dsc boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pat text := '%' || lower(coalesce(trim(q), '')) || '%'; res jsonb;
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  with f as (
    select p.* from profiles p where p.role = rl and (coalesce(trim(q), '') = '' or
      lower(concat_ws(' ', p.name, p.login_id, p.school, p.invite_code)) like pat)
  )
  select jsonb_build_object(
    'total', (select count(*) from profiles where role = rl),
    'found', (select count(*) from f),
    'rows', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select f.id, f.role, f.name, f.login_id, f.school, f.coach_id, f.invite_code, f.is_admin, f.must_change_pw,
        f.terminated, f.created_at, f.last_seen,
        case when rl = 'student' then (select string_agg(distinct c.name, ', ') from profiles c where c.role = 'coach'
          and (c.id = f.coach_id or c.id in (select coach_id from coach_links l where l.student_id = f.id))) end coach_names,
        case when rl = 'coach' then (select count(distinct s.id) from profiles s where s.role = 'student' and not coalesce(s.terminated, false)
          and (s.coach_id = f.id or s.id in (select student_id from coach_links l where l.coach_id = f.id))) end students
      from f order by
        case when srt = 'name' and not dsc then f.name end asc,
        case when srt = 'name' and dsc then f.name end desc,
        case when srt = 'last_seen' and not dsc then f.last_seen end asc nulls last,
        case when srt = 'last_seen' and dsc then f.last_seen end desc nulls last,
        f.name, f.login_id
      offset greatest(off, 0) limit least(greatest(lim, 1), 200)) x)
  ) into res;
  return res;
end $$;

-- 담당 코치 고르기용 짧은 목록
create or replace function public.admin_coach_options() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'invite_code', invite_code) order by name)
    from profiles where role = 'coach'), '[]'::jsonb);
end $$;

-- 명단 올리기 전: 이미 있는 아이디만 돌려줌
create or replace function public.admin_known_logins(ids text[]) returns text[]
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select array_agg(login_id) from profiles where login_id = any(ids)), '{}');
end $$;

create index if not exists profiles_role_name_idx on public.profiles (role, name);
create index if not exists profiles_role_seen_idx on public.profiles (role, last_seen);
create index if not exists coach_links_coach_idx on public.coach_links (coach_id);
create index if not exists activity_day_idx on public.activity (day);

revoke all on function public.admin_overview(), public.admin_list(text, text, int, int, text, boolean),
  public.admin_coach_options(), public.admin_known_logins(text[]) from public, anon;
grant execute on function public.admin_overview(), public.admin_list(text, text, int, int, text, boolean),
  public.admin_coach_options(), public.admin_known_logins(text[]) to authenticated;
