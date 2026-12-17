-- 종이 플래너 사진 첨부 (AI 읽기 대신 사진만 올려 두기)
-- SQL Editor 에서 한 번 실행 (여러 번 실행해도 괜찮아요)
-- 사진은 비공개 저장소 planner-photos/<학생 id>/<날짜>-<시각>.jpg 에 저장돼요.
-- 학생 본인과 연결된 코치, 관리자만 볼 수 있어요.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('planner-photos', 'planner-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "planner photos read" on storage.objects;
drop policy if exists "planner photos add" on storage.objects;
drop policy if exists "planner photos remove" on storage.objects;

create policy "planner photos read" on storage.objects for select to authenticated
  using (bucket_id = 'planner-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_my_student(((storage.foldername(name))[1])::uuid)));

create policy "planner photos add" on storage.objects for insert to authenticated
  with check (bucket_id = 'planner-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_my_student(((storage.foldername(name))[1])::uuid)));

create policy "planner photos remove" on storage.objects for delete to authenticated
  using (bucket_id = 'planner-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_my_student(((storage.foldername(name))[1])::uuid)));
