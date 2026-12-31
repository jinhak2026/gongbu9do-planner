-- 과제: 코치가 과제를 주고, 회원이 제출하고, 코치가 확인
-- workbook.sql 다음에 SQL Editor 에서 실행 (여러 번 실행해도 괜찮아요)

-- 1. 과제 한 줄 = 회원 한 명에게 준 과제 하나
--    files: 코치가 준 파일, answer: 회원이 제출한 것 { text, link, memo, files }
--    status: todo(미제출) → sent(제출, 확인 전) → ok(확인 완료) 또는 redo(다시 하기)
create table if not exists public.homework (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid references public.profiles(id) on delete set null,
  subject text not null check (subject in ('kor', 'math', 'eng', 'sci', 'soc', 'etc')),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  body text not null default '' check (char_length(body) <= 2000),
  due date not null,
  how text not null check (how in ('file', 'text', 'link', 'check', 'book')),
  book text not null default '' check (book = '' or book ~ '^[a-z]{1,3}[0-9]{1,2}(-[0-9]{1,2})?$'),
  files jsonb not null default '[]'::jsonb,
  status text not null default 'todo' check (status in ('todo', 'sent', 'redo', 'ok')),
  answer jsonb not null default '{}'::jsonb,
  note text not null default '' check (char_length(note) <= 2000),
  sent_at timestamptz,
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  check (how <> 'book' or book <> '')
);
create index if not exists homework_student on public.homework (student_id, due desc);

-- 2. 구글 드라이브에 올린 파일 목록 (파일 자체는 드라이브에 있음). 서버 함수 homework-files 만 쓰기
create table if not exists public.homework_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  drive_id text not null,
  name text not null,
  size bigint not null default 0,
  type text not null default '',
  ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists homework_files_owner on public.homework_files (owner_id, created_at desc);

-- 3. 드라이브 연결 정보. 정책이 없어 브라우저에서는 아무도 못 읽음 (서버 함수만)
create table if not exists public.homework_drive (key text primary key, value jsonb not null);

alter table public.homework enable row level security;
alter table public.homework_files enable row level security;
alter table public.homework_drive enable row level security;
revoke all on public.homework, public.homework_files, public.homework_drive from anon, authenticated;
grant all on public.homework, public.homework_files, public.homework_drive to service_role;

-- 읽기: 본인, 담당 코치, 관리자. 쓰기는 아래 함수로만
grant select on public.homework to authenticated;
drop policy if exists "homework read" on public.homework;
create policy "homework read" on public.homework for select to authenticated
  using (student_id = auth.uid() or public.is_my_student(student_id));

-- 파일 번호 목록 → 이름·크기까지 채운 목록. 내가 다 올린 파일만 (다른 사람 파일 번호는 넣을 수 없음)
create or replace function public.homework_file_list(ids jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb; n int := jsonb_array_length(coalesce(ids, '[]'::jsonb));
begin
  if n = 0 then return '[]'::jsonb; end if;
  if n > 5 then raise exception '파일은 5개까지 올릴 수 있어요'; end if;
  select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'size', f.size, 'type', f.type) order by i.o) into r
    from jsonb_array_elements_text(ids) with ordinality i(v, o)
    join homework_files f on f.id = i.v::uuid and f.owner_id = auth.uid() and f.ready;
  if coalesce(jsonb_array_length(r), 0) <> n then raise exception '파일을 다시 올려 주세요'; end if;
  return r;
end $$;

-- 4. 코치: 과제 주기 (여러 회원에게 한 번에). h: {subject,title,body,due,how,book,files:[파일 번호]}
create or replace function public.homework_give(sids uuid[], h jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare s uuid; fs jsonb; n int := 0;
begin
  if auth.uid() is null or coalesce(cardinality(sids), 0) = 0 then raise exception '회원을 골라 주세요'; end if;
  if cardinality(sids) > 300 then raise exception '한 번에 300명까지 보낼 수 있어요'; end if;
  fs := homework_file_list(h->'files');
  for s in select distinct unnest(sids) loop
    if s = auth.uid() or not is_my_student(s) or not exists (select 1 from profiles where id = s and role = 'student') then
      raise exception '담당 회원에게만 과제를 줄 수 있어요';
    end if;
    insert into homework (student_id, coach_id, subject, title, body, due, how, book, files)
    values (s, auth.uid(), h->>'subject', btrim(h->>'title'), btrim(coalesce(h->>'body', '')), (h->>'due')::date, h->>'how',
      case when h->>'how' = 'book' then coalesce(h->>'book', '') else '' end, fs);
    n := n + 1;
  end loop;
  return n;
end $$;

-- 코치: 아직 제출하지 않은 과제 취소
create or replace function public.homework_cancel(hid bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from homework where id = hid and status in ('todo', 'redo') and student_id <> auth.uid() and is_my_student(student_id);
  if not found then raise exception '이미 제출했거나 취소할 수 없는 과제예요'; end if;
end $$;

-- 코치: 확인 완료 또는 다시 하기
create or replace function public.homework_check(hid bigint, ok boolean, txt text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not ok and btrim(coalesce(txt, '')) = '' then raise exception '고칠 점을 적어 주세요'; end if;
  update homework set status = case when ok then 'ok' else 'redo' end, note = btrim(coalesce(txt, '')), checked_at = now()
    where id = hid and status = 'sent' and student_id <> auth.uid() and is_my_student(student_id);
  if not found then raise exception '회원이 제출을 취소했거나 이미 확인한 과제예요'; end if;
end $$;

-- 5. 회원: 제출. a: {text,link,memo,files:[파일 번호]}
create or replace function public.homework_submit(hid bigint, a jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare w text; r jsonb;
begin
  select how into w from homework where id = hid and student_id = auth.uid() and status in ('todo', 'redo') for update;
  if w is null then raise exception '이미 제출했거나 취소된 과제예요'; end if;
  r := jsonb_build_object('memo', left(btrim(coalesce(a->>'memo', '')), 2000));
  if w = 'text' then
    if btrim(coalesce(a->>'text', '')) = '' then raise exception '글을 써 주세요'; end if;
    if length(a->>'text') > 20000 then raise exception '글은 20000자까지 쓸 수 있어요'; end if;
    r := r || jsonb_build_object('text', btrim(a->>'text'));
  elsif w = 'link' then
    if coalesce(btrim(a->>'link'), '') !~* '^https?://[^[:space:]]+$' or length(a->>'link') > 2000 then raise exception 'https:// 로 시작하는 주소를 넣어 주세요'; end if;
    r := r || jsonb_build_object('link', btrim(a->>'link'));
  elsif w = 'file' then
    if jsonb_array_length(coalesce(a->'files', '[]'::jsonb)) = 0 then raise exception '파일을 올려 주세요'; end if;
    r := r || jsonb_build_object('files', homework_file_list(a->'files'));
  end if;
  update homework set status = 'sent', answer = r, sent_at = now() where id = hid;
end $$;

-- 회원: 확인 전이면 제출 취소하고 고치기 (쓴 내용은 남음)
create or replace function public.homework_undo(hid bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update homework set status = case when note <> '' then 'redo' else 'todo' end, sent_at = null
    where id = hid and status = 'sent' and student_id = auth.uid();
  if not found then raise exception '선생님이 이미 확인한 과제예요'; end if;
end $$;

-- 6. 코치 과제 화면: 담당 회원의 과제 (확인 완료는 최근 60일만)
create or replace function public.homework_coach() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(h) || jsonb_build_object('name', p.name) order by h.id desc), '[]'::jsonb)
  from homework h join profiles p on p.id = h.student_id
  where (p.coach_id = auth.uid() or p.id in (select student_id from coach_links where coach_id = auth.uid()))
    and (h.status <> 'ok' or h.checked_at > now() - interval '60 days');
$$;

-- 7. 파일: 이 파일을 받아도 되는 사람인지 확인하고 드라이브 번호를 돌려줌 (올린 사람, 과제를 받은 회원, 담당 코치, 관리자)
create or replace function public.homework_file(fid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f homework_files; k jsonb := jsonb_build_array(jsonb_build_object('id', fid));
begin
  select * into f from homework_files where id = fid and ready;
  if auth.uid() is null or f.id is null or not (coalesce(f.owner_id = auth.uid(), false) or exists (
    select 1 from homework h where (h.files @> k or h.answer->'files' @> k)
      and (h.student_id = auth.uid() or is_my_student(h.student_id)))) then
    raise exception '볼 수 없는 파일이에요';
  end if;
  return jsonb_build_object('drive_id', f.drive_id, 'name', f.name, 'type', f.type, 'size', f.size);
end $$;

-- 드라이브가 연결돼 파일을 올릴 수 있는지
create or replace function public.homework_ready() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from homework_drive where key = 'token');
$$;

revoke all on function public.homework_file_list(jsonb), public.homework_give(uuid[], jsonb), public.homework_cancel(bigint), public.homework_check(bigint, boolean, text),
  public.homework_submit(bigint, jsonb), public.homework_undo(bigint), public.homework_coach(), public.homework_file(uuid), public.homework_ready() from public, anon, authenticated;
grant execute on function public.homework_give(uuid[], jsonb), public.homework_cancel(bigint), public.homework_check(bigint, boolean, text),
  public.homework_submit(bigint, jsonb), public.homework_undo(bigint), public.homework_coach(), public.homework_file(uuid), public.homework_ready() to authenticated;

-- 8. 실시간 동기화
do $$ begin
  alter publication supabase_realtime add table public.homework;
exception when duplicate_object then null; end $$;
