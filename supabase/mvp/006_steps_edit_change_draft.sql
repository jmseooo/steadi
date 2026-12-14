-- 006: 타임라인 직접 고치기 + 변경 사항 초안 (schema.sql·002~005 실행 뒤 한 번 실행). 다현 PR #21 질문 → 민서
--
-- 1) projects.steps_edited_at: 사용자가 타임라인(steps)을 직접 고친 때.
--    값이 있으면 새벽 정리(src/lib/batch/digest.ts)가 steps를 덮어쓰지 않는다 (AI에게는 참고로만 보여 줌).
--    화면은 steps와 steps_edited_at = now()를 같이 저장한다 (projects는 이미 내 줄 고치기 권한이 있음).
-- 2) changes.draft: 변경 카드 버튼을 누르면 보여 줄 글 (답장 초안·조정안·준비 목록). 새벽 AI가 같이 쓴다.
--    예전에 쌓인 카드는 빈 글 → 화면은 버튼을 숨긴다. 브라우저는 읽기만 (AI가 만드는 표).

alter table public.projects add column if not exists steps_edited_at timestamptz;
comment on column public.projects.steps_edited_at is '사용자가 타임라인을 직접 고친 때. 있으면 새벽 정리가 steps를 덮어쓰지 않음';

alter table public.changes add column if not exists draft text not null default '';
comment on column public.changes.draft is '버튼을 누르면 보여 줄 글 (답장 초안·조정안·준비 목록). 비어 있으면 버튼 숨김';
