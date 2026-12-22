-- 코치 화면을 가볍게 + 학생별 코치 메모
-- multi_coach.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)

-- 1. 담당 회원 목록: 플래너 기록 대신 화면에 필요한 숫자만. t 는 코치 기기의 오늘 날짜
create or replace function public.coach_overview(t date) returns jsonb
language sql stable security definer set search_path = public as $$
  with st as (
    select p.id, p.name, p.login_id, p.school, p.terminated, p.created_at, coalesce(pl.data, '{}'::jsonb) d
    from profiles p left join planners pl on pl.student_id = p.id
    where p.role = 'student' and (p.coach_id = auth.uid()
      or p.id in (select student_id from coach_links where coach_id = auth.uid()))
  ), tk as (
    select st.id, x->>'date' k, count(*)::int n, count(*) filter (where x->>'done' = 'true')::int dn
    from st, jsonb_array_elements(case when jsonb_typeof(d->'tasks') = 'array' then d->'tasks' else '[]'::jsonb end) x
    where x->>'date' ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' and x->>'date' between to_char(t - 401, 'YYYY-MM-DD') and to_char(t, 'YYYY-MM-DD')
    group by 1, 2
  ), ce as (
    select st.id, e.key k, (select count(*) from jsonb_object_keys(e.value))::int * 10 m
    from st, jsonb_each(case when jsonb_typeof(d->'cells') = 'object' then d->'cells' else '{}'::jsonb end) e
    where jsonb_typeof(e.value) = 'object' and e.key ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'
      and e.key between to_char(t - 401, 'YYYY-MM-DD') and to_char(t, 'YYYY-MM-DD')
  ), dy as materialized (
    select coalesce(tk.id, ce.id) id, coalesce(tk.k, ce.k)::date k, coalesce(tk.n, 0) n, coalesce(tk.dn, 0) dn, coalesce(ce.m, 0) m
    from tk full join ce on tk.id = ce.id and tk.k = ce.k
  ), act as (
    select id, k, row_number() over (partition by id order by k desc)::int rn, max(k) over (partition by id) mx
    from dy where m > 0 or dn > 0
  ), stk as (  -- 오늘(없으면 어제)부터 이어진 날 수
    select id, least(count(*), 400) n from act where mx >= t - 1 and mx - k = rn - 1 group by id
  ), agg as (
    select id, sum(n) filter (where k between t - 7 and t - 1) n7, sum(dn) filter (where k between t - 7 and t - 1) d7,
      min(t - k) filter (where n > 0 or m > 0) idle,
      coalesce(sum(m) filter (where k = t), 0) tm, coalesce(sum(n) filter (where k = t), 0) tn
    from dy group by id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', st.id, 'name', st.name, 'login_id', st.login_id, 'school', st.school, 'terminated', st.terminated, 'created_at', st.created_at,
    'streak', coalesce(stk.n, 0), 'idle', least(coalesce(agg.idle, 60), 60),
    'r7', case when agg.n7 > 0 then round(agg.d7::numeric / agg.n7 * 100) end,
    'todayMin', coalesce(agg.tm, 0), 'wrote', coalesce(agg.tn, 0) > 0,
    'classDays', coalesce(st.d->'classDays', '[]'::jsonb), 'classMoves', coalesce(st.d->'classMoves', '{}'::jsonb),
    'sc', case when st.d->'startCheck' is null or jsonb_typeof(st.d->'startCheck') <> 'object' then null
      when st.d->'startCheck'->>'doneAt' is not null and st.d->'startCheck'->'scores' is not null then (st.d->'startCheck') - 'answers'
      else st.d->'startCheck' end
  ) order by st.created_at, st.id), '[]'::jsonb)
  from st left join stk on stk.id = st.id left join agg on agg.id = st.id;
$$;

-- 2. 고른 회원 한 명: 최근 14일 공부 시간, 최근 60일 과목별 완료 수
create or replace function public.coach_student(sid uuid, t date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb;
begin
  if not public.is_my_student(sid) then raise exception '담당 회원만 볼 수 있어요'; end if;
  select data into d from planners where student_id = sid; d := coalesce(d, '{}'::jsonb);
  return jsonb_build_object(
    'mins', (select jsonb_agg(case when jsonb_typeof(d->'cells'->k) = 'object'
        then (select count(*) from jsonb_object_keys(d->'cells'->k)) * 10 else 0 end order by k)
      from (select to_char(t - i, 'YYYY-MM-DD') k from generate_series(0, 13) i) q),
    'by', (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from (
      select k, jsonb_object_agg(s, jsonb_build_array(dn, n)) v from (
        select x->>'date' k, coalesce(x->>'s', 'etc') s, count(*) n, count(*) filter (where x->>'done' = 'true') dn
        from jsonb_array_elements(case when jsonb_typeof(d->'tasks') = 'array' then d->'tasks' else '[]'::jsonb end) x
        where x->>'date' between to_char(t - 60, 'YYYY-MM-DD') and to_char(t, 'YYYY-MM-DD') group by 1, 2) a group by k) b));
end $$;

revoke all on function public.coach_overview(date), public.coach_student(uuid, date) from public, anon;
grant execute on function public.coach_overview(date), public.coach_student(uuid, date) to authenticated;

-- 3. 학생별 코치 메모: 쓴 코치만 봄. '함께 보기'(shared)를 켠 메모만 다른 담당 코치도 봄. 학생은 읽을 수 없음. 고치기·지우기는 쓴 사람만
create table if not exists public.coach_notes (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default '',
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.coach_notes add column if not exists shared boolean not null default false;
create index if not exists coach_notes_student on public.coach_notes (student_id, created_at desc);
alter table public.coach_notes enable row level security;
revoke all on public.coach_notes from anon, authenticated;
grant select, delete on public.coach_notes to authenticated;
grant insert (student_id, body, shared), update (body, shared) on public.coach_notes to authenticated;

create or replace function public.coach_note_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.author_id := auth.uid();
  select name into new.author_name from profiles where id = auth.uid();
  new.author_name := coalesce(new.author_name, '');
  return new;
end $$;
drop trigger if exists coach_note_author on public.coach_notes;
create trigger coach_note_author before insert on public.coach_notes for each row execute function public.coach_note_author();

drop policy if exists "notes read" on public.coach_notes;
create policy "notes read" on public.coach_notes for select to authenticated
  using ((author_id = auth.uid() or shared) and public.is_my_student(student_id));
drop policy if exists "notes insert" on public.coach_notes;
create policy "notes insert" on public.coach_notes for insert to authenticated with check (public.is_my_student(student_id));
drop policy if exists "notes update" on public.coach_notes;
create policy "notes update" on public.coach_notes for update to authenticated
  using (author_id = auth.uid() and public.is_my_student(student_id)) with check (author_id = auth.uid());
drop policy if exists "notes delete" on public.coach_notes;
create policy "notes delete" on public.coach_notes for delete to authenticated
  using (author_id = auth.uid() and public.is_my_student(student_id));
