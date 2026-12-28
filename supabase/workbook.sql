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

-- 실시간 동기화
do $$ begin
  alter publication supabase_realtime add table public.workbooks;
exception when duplicate_object then null; end $$;
