-- 의견 답변: 관리자가 답변을 쓰면, 의견을 보낸 사람이 '의견' 창의 '내 의견'에서 봄
-- feedback.sql 다음에 실행 (여러 번 실행해도 괜찮아요)
alter table public.feedback add column if not exists reply text not null default '';
alter table public.feedback add column if not exists replied_at timestamptz;
alter table public.feedback add column if not exists replied_by text not null default '';
alter table public.feedback add column if not exists reply_seen boolean not null default false;

-- 답변 쓰기·고치기 (빈 글이면 답변 지우기). 답변하면 '확인함'으로 바뀜
create or replace function public.admin_feedback_reply(fid bigint, txt text) returns void
language plpgsql security definer set search_path = public as $$
declare t text := btrim(coalesce(txt, '')); nm text;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  if length(t) > 3000 then raise exception '3000자 이내로 적어 주세요'; end if;
  select name into nm from profiles where id = auth.uid();
  if t = '' then
    update feedback set reply = '', replied_at = null, replied_by = '', reply_seen = false where id = fid;
  else
    update feedback set reply = t, replied_at = now(), replied_by = coalesce(nm, ''), reply_seen = false, checked = true where id = fid;
  end if;
end $$;

-- 내가 보낸 의견과 답변 (최근 50개)
create or replace function public.my_feedback() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'message', f.message, 'created_at', f.created_at,
      'reply', f.reply, 'replied_at', f.replied_at, 'reply_seen', f.reply_seen) order by f.created_at desc)
    from (select * from feedback where user_id = auth.uid() order by created_at desc limit 50) f), '[]'::jsonb);
end $$;

-- 답변을 읽음으로 표시
create or replace function public.my_feedback_seen() returns void
language plpgsql security definer set search_path = public as $$
begin
  update feedback set reply_seen = true where user_id = auth.uid() and reply <> '' and not reply_seen;
end $$;

revoke all on function public.admin_feedback_reply(bigint, text), public.my_feedback(), public.my_feedback_seen() from public, anon;
grant execute on function public.admin_feedback_reply(bigint, text), public.my_feedback(), public.my_feedback_seen() to authenticated;
