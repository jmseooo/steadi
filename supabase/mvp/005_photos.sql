-- 005: 사진 업로드 (schema.sql·002~004 실행 뒤 한 번 실행) — 초안 (윤진, PR #10). 실행은 민서
--
-- 사용자가 기기에서 직접 고른 사진만 브라우저에서 줄여(긴 변 1600px, webp·jpeg) Storage에 올린다.
-- 사진 설명 글은 raw_records 한 줄(source = 'photo')의 text에, 사진 파일 위치는 새 칸 media_path에.
-- DB에는 글만 둔다는 원칙(500MB 한도) 그대로 — 사진 파일은 Storage(무료 1GB)에만.
--
-- 경로 규칙: photos 버킷 안 <user_id>/<무작위 id>.webp
--   Storage 정책이 경로 첫 폴더 = 내 id 인 파일만 올리고·보고·지우게 막는다 (비공개 버킷 — 공개 주소 없음,
--   화면은 잠깐 쓰는 서명 주소로만 본다)

-- ─── Storage 버킷 ────────────────────────────────────
-- 비공개. 한 장 2MB까지 (줄인 사진은 보통 300KB 안팎), 브라우저에서 다시 만든 webp·jpeg만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ─── Storage 정책: 자기 폴더만 ─────────────────────────
-- 덮어쓰기(update)는 열지 않는다 — 사진은 새 이름으로만 올리고, 바꾸려면 지우고 다시
drop policy if exists "photos: 내 폴더 보기" on storage.objects;
drop policy if exists "photos: 내 폴더에 올리기" on storage.objects;
drop policy if exists "photos: 내 폴더에서 지우기" on storage.objects;

create policy "photos: 내 폴더 보기" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos: 내 폴더에 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos: 내 폴더에서 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ─── raw_records.media_path ─────────────────────────
-- 사진 기록이 가리키는 Storage 경로. raw_records는 이미 "own rows" 정책·표 단위 권한이 있어 칸만 더한다.
-- 경로 첫 폴더가 그 줄의 주인과 같아야 한다: 다른 사람 사진 경로를 적어 두면 새벽 배치(secret 키, RLS 건너뜀)가
-- 그 사진을 읽어 AI로 보낼 수 있으니 DB에서 막는다
alter table public.raw_records add column if not exists media_path text;

alter table public.raw_records drop constraint if exists raw_records_media_path_owner;
alter table public.raw_records add constraint raw_records_media_path_owner
  check (media_path is null or split_part(media_path, '/', 1) = user_id::text);

comment on column public.raw_records.media_path is '사진 기록의 Storage 경로 (photos 버킷 <user_id>/<id>.webp). 사진이 아니면 비어 있음';

-- 정할 것 (PR #10):
-- - 회원 탈퇴 cascade는 Storage 파일을 지우지 않는다 → 탈퇴 처리에서 photos/<user_id>/ 를 같이 지워야 함
-- - 기록을 지울 때 사진 파일도 같이 지울지 (지금은 화면에서 둘 다 지운다)
