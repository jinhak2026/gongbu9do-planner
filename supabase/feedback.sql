-- 베타 의견 접수: 로그인한 사용자가 보내고, 관리자만 본다 (답변 기능 없음)
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null default '',
  login_id text not null default '',
  role text not null default '',
  page text not null default '',
  device text not null default '',
  message text not null,
  checked boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

create or replace function public.send_feedback(msg text, pg text, dev text) returns void
language plpgsql security definer set search_path = public as $$
declare p profiles;
begin
  if auth.uid() is null then raise exception '로그인 후에 보낼 수 있어요'; end if;
  if coalesce(btrim(msg), '') = '' then raise exception '내용을 적어 주세요'; end if;
  if length(msg) > 3000 then raise exception '3000자 이내로 적어 주세요'; end if;
  if (select count(*) from feedback where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception '잠시 후에 다시 보내 주세요';
  end if;
  select * into p from profiles where id = auth.uid();
  insert into feedback (user_id, name, login_id, role, page, device, message)
  values (auth.uid(), coalesce(p.name, ''), coalesce(p.login_id, ''), coalesce(p.role, ''), left(coalesce(pg, ''), 200), left(coalesce(dev, ''), 300), btrim(msg));
end $$;

create or replace function public.admin_feedback() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요'; end if;
  return coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at desc) from feedback f), '[]'::jsonb);
end $$;

create or replace function public.admin_feedback_update(fid bigint, chk boolean, del boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  if del then delete from feedback where id = fid; else update feedback set checked = chk where id = fid; end if;
end $$;

revoke all on function public.send_feedback(text, text, text), public.admin_feedback(), public.admin_feedback_update(bigint, boolean, boolean) from public, anon;
grant execute on function public.send_feedback(text, text, text), public.admin_feedback(), public.admin_feedback_update(bigint, boolean, boolean) to authenticated;
