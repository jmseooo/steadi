-- 003: 대화방 속 내 이름 (schema.sql·002 실행 뒤 한 번 실행)
--
-- 카톡·AI 대화 내보내기 파일에는 "누가 나인지" 표시가 없다. 파일을 올릴 때 대화방마다 사용자가 고른 이름을
-- 동의와 같은 줄에 저장하고, 새벽 배치가 이 이름을 "사용자"로 보고 경험 카드를 만든다.
-- 비어 있으면(노션처럼 작성자가 없는 곳) 프로필 이름만 쓴다.
-- consents는 로그인 사용자가 자기 줄을 읽고 쓰는 표라(정책·권한 이미 있음) 칸만 더한다.

alter table public.consents add column if not exists my_name text;

comment on column public.consents.my_name is '이 대화방에서 사용자의 이름 (카톡 [민서] 같은 작성자 이름). 업로드할 때 사용자가 고른다';
