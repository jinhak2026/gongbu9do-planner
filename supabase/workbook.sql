-- 회원별 워크북 기록. schema.sql, multi_coach.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)
-- 한 회원 · 워크북 하나 = 한 줄. key 는 워크북 번호(h9-3 등), '_' 는 워크북에서 넣은 할 일
create table if not exists public.workbooks (
  student_id uuid not null references public.profiles(id) on delete cascade,
  key text not null check (key ~ '^(_|[a-z]{1,3}[0-9]{1,2}(-[0-9]{1,2})?)$'),
  data jsonb not null default '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (student_id, key)
);

-- 읽기: 본인, 담당 코치, 관리자. 쓰기는 아래 함수로만
alter table public.workbooks enable row level security;
revoke all on public.workbooks from anon, authenticated;
grant select on public.workbooks to authenticated;
drop policy if exists "workbook read" on public.workbooks;
create policy "workbook read" on public.workbooks for select to authenticated
  using (student_id = auth.uid() or public.is_my_student(student_id));

-- 바뀐 칸만 저장 (회원과 코치가 동시에 다른 칸을 써도 서로 안 지워지게)
-- patch: { "h9-3": { "set": { "3.0.1": "수학 숙제" }, "del": ["3.1.1"] } }
create or replace function public.patch_workbook(sid uuid, patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare k text; p jsonb; dels text[];
begin
  if auth.uid() is null or not (sid = auth.uid() or public.is_my_student(sid)) then
    raise exception 'not allowed';
  end if;
  -- 여러 줄을 늘 같은 순서로 잠가 두 사람이 동시에 저장해도 멈추지 않게 함
  for k, p in select e.key, e.value from jsonb_each(patch) e order by e.key loop
    dels := array(select jsonb_array_elements_text(coalesce(p->'del', '[]'::jsonb)));
    insert into workbooks as w (student_id, key, data, updated_by, updated_at)
    values (sid, k, coalesce(p->'set', '{}'::jsonb), auth.uid(), now())
    on conflict (student_id, key) do update
      set data = (w.data || excluded.data) - dels, updated_by = auth.uid(), updated_at = now();
  end loop;
end $$;
revoke execute on function public.patch_workbook(uuid, jsonb) from public, anon;
grant execute on function public.patch_workbook(uuid, jsonb) to authenticated;

-- 워크북에서 넣은 할 일·시험·매주 고정을 플래너 기록에 합침. 규칙은 src/wbplan.js 의 applyPlan 과 같아야 함
-- wb 가 붙은 할 일(워크북에서 넣은 것)만 고치거나 지울 수 있음
create or replace function public.patch_plan(sid uuid, patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare d jsonb; ts jsonb; u jsonb; e jsonb; old jsonb; evs jsonb; wev jsonb; lst jsonb; rest jsonb; parts text[]; dt text; had boolean;
begin
  if auth.uid() is null or not (sid = auth.uid() or public.is_my_student(sid)) then
    raise exception 'not allowed';
  end if;
  insert into planners (student_id, data) values (sid, '{}'::jsonb) on conflict (student_id) do nothing;
  select data into d from planners where student_id = sid for update;
  d := coalesce(d, '{}'::jsonb);

  if jsonb_array_length(coalesce(patch->'del', '[]'::jsonb)) + jsonb_array_length(coalesce(patch->'up', '[]'::jsonb)) > 0 then
    select coalesce(jsonb_agg(x order by n), '[]'::jsonb) into ts
      from jsonb_array_elements(case when jsonb_typeof(d->'tasks') = 'array' then d->'tasks' else '[]'::jsonb end) with ordinality t(x, n)
      where not (x ? 'wb' and coalesce(patch->'del', '[]'::jsonb) @> jsonb_build_array(x->'id'));
    for u in select value from jsonb_array_elements(coalesce(patch->'up', '[]'::jsonb)) loop
      select x into old from jsonb_array_elements(ts) x where x->'id' = u->'id' limit 1;
      if old is not null then
        if old ? 'wb' then
          select jsonb_agg(case when x->'id' = u->'id' then x || u else x end order by n) into ts from jsonb_array_elements(ts) with ordinality t(x, n);
        end if;
      elsif u ? 'date' and u ? 'wb' then
        if u->'wb' ? 'fx' and exists (select 1 from jsonb_array_elements(ts) x where x->'wb'->>'fx' = u->'wb'->>'fx' and x->'wb'->>'o' = u->'wb'->>'o') then continue; end if;
        ts := ts || jsonb_build_array(u);
      end if;
    end loop;
    d := d || jsonb_build_object('tasks', ts);
  end if;

  if jsonb_array_length(coalesce(patch->'ev', '[]'::jsonb)) > 0 then
    evs := coalesce(d->'events', '{}'::jsonb); wev := coalesce(d->'wbEv', '{}'::jsonb);
    for e in select value from jsonb_array_elements(patch->'ev') loop
      dt := e->>'date'; lst := coalesce(wev->dt, '[]'::jsonb);
      parts := array_remove(string_to_array(coalesce(evs->>dt, ''), ', '), '');
      had := exists (select 1 from jsonb_array_elements(lst) x where x->>'k' = e->>'k' and x->>'t' = e->>'t');
      select coalesce(jsonb_agg(x order by n), '[]'::jsonb) into rest from jsonb_array_elements(lst) with ordinality t(x, n)
        where not (x->>'k' = e->>'k' and x->>'t' = e->>'t');
      if e->>'x' = '+' then
        wev := wev || jsonb_build_object(dt, rest || jsonb_build_array(jsonb_build_object('k', e->'k', 's', e->'s', 't', e->'t')));
        if not (e->>'t' = any(parts)) then evs := evs || jsonb_build_object(dt, array_to_string(parts || (e->>'t'), ', ')); end if;
      else
        if jsonb_array_length(rest) > 0 then wev := wev || jsonb_build_object(dt, rest); else wev := wev - dt; end if;
        if had and not exists (select 1 from jsonb_array_elements(rest) x where x->>'t' = e->>'t') then
          parts := array_remove(parts, e->>'t');
          if cardinality(parts) > 0 then evs := evs || jsonb_build_object(dt, array_to_string(parts, ', ')); else evs := evs - dt; end if;
        end if;
      end if;
    end loop;
    d := d || jsonb_build_object('events', evs, 'wbEv', wev);
  end if;

  if patch ? 'fix' then d := d || jsonb_build_object('wbFix', patch->'fix'); end if;
  -- client_id 를 'workbook' 으로 두면 열려 있는 플래너 화면이 모두 새 내용을 받음
  update planners set data = d, client_id = 'workbook', updated_by = auth.uid(), updated_at = now() where student_id = sid;
end $$;
revoke execute on function public.patch_plan(uuid, jsonb) from public, anon;
grant execute on function public.patch_plan(uuid, jsonb) to authenticated;

-- 실시간 동기화
do $$ begin
  alter publication supabase_realtime add table public.workbooks;
exception when duplicate_object then null; end $$;
