# Steadi MVP 남은 일

마지막 정리: 2026-12-16 · 기준 브랜치 `mvp`
끝난 일은 `[x]`로 바꾸고, 새로 생긴 일은 해당 칸 아래에 추가한다. 담당: 민서(리드·뼈대) / 제나(로그인·카톡·동의) / 윤진(AI 대화·사진·캘린더) / 다현(화면). 항목 앞 ①~⑤는 핵심 흐름 순서, 🟢 쉬움 · 🟡 보통 · 🔴 어려움(민서)

**진행 방식: 주차 일정 없이 ASAP.** 기능 하나가 끝나면 바로 다음으로 간다. 순서는 아래 "핵심 흐름 순서"를 따르고, 막히는 일은 기다리지 말고 다른 일부터 한다.

### 핵심 흐름 순서
1. 로그인 → 내 데이터만 보인다
2. 카톡·노션 기록이 DB에 쌓인다
3. 쌓인 기록으로 Project 화면이 채워진다 (AI 1차 — 가장 중요)
4. Home·Growth·Connection이 매일 새로 바뀐다 (새벽 배치·연결된 경험)
5. 연동 늘리기, 사용자 테스트

## 민서 답할 것

팀원이 PR·이슈에서 민서에게 물은 것. 물으면 바로 여기 적고, 답을 올리면 체크한다 (막혀 있는 사람이 생기지 않게).

- [x] 다현 (#21): `steps_edited_at`·변경 카드 `draft` → 006으로 만들고 #21 댓글 (2026-12-14)
- [x] 다현 (#24): `src/lib/projects/` 새 폴더 자리 → 좋음, 그대로 (2026-12-16)
- [x] 다현 (메시지): 로그인했는데 새로고침하면 회원가입 화면 → 민서가 고침 184bbc7, #24 댓글 (2026-12-16)
- [x] 윤진 (#18): AI 대화 분석 동의 방식·`author` → 대화 고르기 + 동의 한 번, 서비스마다 consents 한 줄 (2026-12-16, 12-10 질문 — 늦음)
- [x] 제나 (#26-2): 구글 클라이언트 비밀번호 각자 만들기 → 좋음, 기존 것 지우지 않기 · 지금은 윤진만 (2026-12-17)
- [x] 제나 (#26-4): 카카오 비즈 앱 전환 막힘 → 그때까지 구글 로그인으로만 시험, 정사각형 아이콘 민서가 전달 (2026-12-17)

## 지금까지 끝난 것

- [x] Supabase 프로젝트 (조직 Steadi · Steadi-project · 도쿄), 민서 Developer 초대
- [x] `mvp` 브랜치, `CLAUDE.md` 작업 규칙, Vercel 미리보기 환경변수 (Supabase 주소·키, Gemini 키)
- [x] 데이터 형식 `src/lib/model.ts` (줄바꿈은 Figma처럼 AI가 넣음)
- [x] 데이터 함수 입구 `src/lib/data.ts` — 화면은 page.tsx → 데이터 함수 → props로만 데이터를 받는다
- [x] DB 표 초안 `supabase/mvp/schema.sql` (표 13개, RLS, 탈퇴 시 전부 삭제)
- [x] Gemini 실험 `scripts/ai/digest.mjs` — 가짜 카톡 → 경험 카드 5장, 화면 규칙 통과

## 합류 준비 (지금)

- [x] **제나** GitHub 초대(JenaSeo) 수락
- [x] **제나** `git switch mvp` → `npm ci` → `.env.local` 넣기 → `npm run dev`
- [x] **민서** 제나에게 제나용 합류 안내 보내기 (아래 "합류 안내"에서 GitHub·Supabase 초대 줄 빼고, Owner 일 추가: 윤진·다현 Developer 초대, secret 키 민서에게 개인 메시지로)
- [x] **민서** 제나에게 `.env.local` Supabase 값 2개 비공개 전달 (`NEXT_PUBLIC_APP_SUPABASE_URL`, `..._PUBLISHABLE_KEY`). Gemini 키는 제나가 직접 발급

- [x] **팀원 2명 추가 합류** (2026-11-24 결정)
  - [x] **민서** 윤진·다현에게 합류 안내 보내기 (아래 "합류 안내" 문구 그대로)
  - [x] GitHub 아이디 확인: 다현 `dabb0ng`(레포 멤버), 윤진 `yunjin0998-ai`
  - [x] 윤진 레포 초대 수락 (https://github.com/jmseooo/steadi/invitations)
  - [ ] 제나(Supabase Owner)가 `Steadi` 조직에 Developer로 초대
  - [x] `CLAUDE.md` 규칙 4명 기준으로 갱신 (합류 예정 2칸, 백로그에 이름 적고 시작, 데이터는 data.ts로만, mvp 직접 푸시 금지, PR 전 검사, Gemini 키 각자)
  - [x] 역할 나누기 → 모두 개발, 가장 어려운 뼈대(🔴)만 민서: 제나(로그인·카톡·동의) · 윤진(AI 대화·사진·캘린더) · 다현(화면)
  - [x] 이름 정하기: 윤진(AI 대화·사진·캘린더), 다현(화면)
  - [x] GitHub 아이디 확인되면 `CLAUDE.md` 역할 표 채우기
  - [ ] 각자 Gemini 개발용 키 따로 발급 (무료 한도를 4명이 나눠 쓰지 않게)
  - [x] `.env.local` 값 비공개 전달, 첫 실행 확인 (윤진·다현 모두 로컬에서 실행·PR)

## DB 표

- [x] **민서** 결정할 것 3개 (2026-11-26)
  - [x] `raw_records` 저장 단위: 카톡·AI 대화는 메시지 1개, 노션은 페이지 1개, 캘린더는 일정 1개 = 1줄. 노션·캘린더는 원본이 고쳐지면 덮어씀
  - [x] `connections.scope` 형식: 모든 서비스 `[{ id?, title }]`
  - [x] 원본 링크(`url`): 있는 곳(노션·캘린더)만 저장, 카톡·AI 대화는 저장된 원문을 보여 줌
- [x] Supabase SQL Editor에서 `supabase/mvp/schema.sql` 실행 (표 13개, 전부 RLS, 로그인 안 하면 401 확인)
- 규칙: 표를 바꿀 때는 `schema.sql`을 다시 돌리지 않고 `supabase/mvp/` 아래 변경 SQL을 새 파일로 남긴다 (이미 실행됨)
- [x] **제나(Owner)** 새벽 배치용 Supabase secret 키 발급 (2026-12-02, `.env.local`·레포 Secrets) → 민서가 서버 환경변수로 (Developer 권한으로는 못 볼 수 있음)
- [x] 남의 프로젝트·연결 카드를 가리키지 못하게 막기 (`(id, user_id)` 외래키)
- [x] AI가 만든 표는 브라우저에서 상태 칸(보관·메모·성장의 순간·읽음·닫기)만 고치게 (칸 단위 grant). 프로필은 이름·알림 설정만

## AI (민서)

- [x] **무료 등급 503 대비** — 실험 중 "요청이 몰려 있음"(503)이 자주 났고, 5·15·45초 뒤 다시 시도해도 실패한 적이 있다.
  새벽 배치는 실패한 사용자·프로젝트를 표시해 두고 다음 날 다시 처리하게 만든다. 한 번에 몰아 부르지 말고 사이에 간격을 둔다. → 됨: 바쁘면 그 프로젝트는 "안 읽음"으로 남겨 다음 날, 호출 사이 4초
- 규칙: **모델은 `gemini-3.5-flash-lite` 유지** — 상위 `gemini-3.5-flash`는 오히려 줄 길이 규칙을 4번 넘겼다. lite가 빠르고(약 14초) 규칙도 지켰다.
- [x] **프롬프트 수정 재확인** — 피드백 이름 띄어쓰기("자리 이동 요청"), 피드백 요약 해요체 확인 (2026-11-27)
- [x] **프롬프트 수정 (윤진 PR #7 샘플 근거)** — 피드백 받고 고친 행동도 카드로, 계기가 다른 행동은 카드 나누기, 처음 정한 계획·스스로 고친 방법은 "변경 사항" 아님, "~죠" 금지, 긴 줄 다시 나누기 최대 2번(글자 수 같이 보냄). 샘플 4개로 전·후 비교, 2번 돌려 긴 줄 0 (2026-12-09)
- [x] **검수표(#8) 고칠 거리 반영** — 조언은 "조언을 듣고 ~했어요"로, 기록에 없는 이유·어려움·결과 금지(결과 없으면 "~하려 했어요"), 결과 기록 id 포함, 이미 반영한 피드백은 "효과 확인" 제안, 피드백 이름 띄어쓰기·해요체 요약, 피드백 출처(대화방 이름)는 코드가 기록에서 채움, 타임라인 지금 단계, 카드 끝 "~죠"는 자동 다시 쓰기, temperature 0.4→0.2. 샘플 3개로 4번 돌려 확인 (2026-12-09)
- [ ] 🟡 남은 AI 품질: 영어 표현("um")을 가끔 그대로 씀, 결과 숫자(14번→6번)가 카드에 안 들어갈 때가 있음, 줄을 의미 단위가 아닌 곳에서 끊을 때가 있음("기출 / 문제") — 다음 검수 때 다시 보기
- [x] 같은 기록으로 여러 번 돌려 결과가 얼마나 흔들리는지 확인 — 2회: 카드 5장/4장, 같은 경험(합주 일정·소리 맞추기·불참 대응·공연 시간 단축), 피드백·변경 사항 같음. 줄 길이를 어긴 카드만 한 번 더 줄바꿈 요청(`rewrapCards`)해서 둘 다 통과
- [x] 실험 코드를 실제 서버 코드(`src/lib/ai/`)로 옮기기: 프로젝트 묶기(`group.ts`), 목표 대화(`goal.ts`), 프로젝트 정리(`digest.ts` `digestProject`)
- [x] 연결된 경험 + 제안 카드 — `src/lib/ai/connect.ts` `makeConnection`, 새벽 배치 3단계 `src/lib/batch/connect.ts` `connectUser`: 임베딩(`gemini-embedding-001` 768) 채우기 → 최근 3일 카드마다 다른 프로젝트의 가장 비슷한 카드(유사도 0.83 이상, 상위 5%쯤) 최대 2장 → AI가 같은 행동 방식인지 판단해 이야기·제안 작성 → `connected_cards`·`suggestions` 저장. 하루 최대 2개. 프로토타입 카드 33장 → "복잡한 대상을 쪼개어, 해야 할 일을 정리했어요", "여러 선택지를 마주할 때, 기준을 세워 비교하고 골랐어요" (가짜 DB, 실제 Gemini)
  - 참고: 임베딩만으로는 구분이 약함 (이야기 쌍 중앙 0.81, 아무 쌍 중앙 0.78) → 후보만 고르고 판단은 AI
- [x] 히스토리 "이어지는 경험 N개를 찾았어요"는 출처가 `manual`이라 지금 홈 히스토리에서 빠짐 (아이콘 정하기 — 다현 히스토리 아이콘과 같이) — PR #17: 스테디 아이콘으로 보여 줌
- [x] AI 결과 DB 저장 — `src/lib/batch/digest.ts` `digestUser`: 새 기록을 같은 대화방·페이지의 프로젝트로 배정 → 프로젝트마다 안 읽은 기록(최대 300개) → `digestProject` → 경험 카드·피드백·변경 사항 넣기, 타임라인·인사이트 바꾸기, 히스토리 한 줄 → 마지막에 기록 읽음 표시. Gemini가 바쁘면 그 프로젝트만 건너뛰고 다음 날 다시 (읽음 표시를 안 해서). 밴드 시험 대화 23개 → 카드 5·피드백 1·변경 2, 두 번째 실행은 할 일 없음 확인 (가짜 DB)
- [x] 실제 DB로 AI 정리 저장 (`digestOneProject`, secret 키)
- [x] 대화방 속 내 이름 저장 칸 `consents.my_name` (`003_consent_my_name.sql`) + 배치가 그 이름을 "나"로 씀. 화면은 다현(#3), 저장은 제나(#4)
- [x] `003_consent_my_name.sql` Supabase에서 실행 (2026-12-02)
- [ ] 저장 도중 실패하면 일부 카드가 이미 들어간 채 다음 날 다시 만들어질 수 있음 → 사용자가 늘면 한 번에 저장하는 DB 함수로
- [x] 새벽 배치 실행 틀 — GitHub Actions 예약 실행(`.github/workflows/nightly.yml`, 한국 새벽 3시쯤) → `scripts/batch/nightly.mts` → `runNightly`(`src/lib/batch/nightly.ts`). Vercel Cron은 운영(production) 배포에서만 돌아서 미리보기만 쓰는 MVP에는 못 씀. 50분 넘으면 남은 사용자는 내일, 로그엔 숫자만 (공개 레포)
- [x] `nightly.yml`을 main에도 넣음 (GitHub은 기본 브랜치의 워크플로만 예약 실행). main은 Vercel 배포 안 함(`vercel.json`) — 앱 코드가 없어 매번 실패 배포가 생겨서
- [x] 레포 Secrets: `NEXT_PUBLIC_APP_SUPABASE_URL`, `GEMINI_API_KEY`
- [x] secret 키 → 레포 Secrets, "새벽 배치" 다시 켬, 직접 한 번 돌려 성공 (사용자 0명이라 할 일 없음, 2026-12-02)
- [x] Vercel 미리보기(mvp)에도 `SUPABASE_SECRET_KEY` (온보딩 첫 정리 `digestNewProjects`용, 2026-12-02 — 민감 값으로 넣고 다시 배포)
- [x] 새벽 배치에 노션 다시 읽기·토큰 갱신 — `src/lib/batch/notion.ts` `syncNotion`: 지난 동기화 뒤 고친 페이지만 본문 읽기 → 저장(바뀐 페이지는 다시 "안 읽음") → 히스토리 "노션에서 … 페이지 N개를 가져왔어요". 만료 1시간 전 토큰 갱신, 연결이 끊기면 `connections.status = error`
- [x] 노션 연결이 끊긴(`status = error`) 사용자 알아내기 — 새벽 정리가 거부되면 `error`, 다시 연결하면 `on`. 데이터 함수 `getReconnectAlerts(next)` → `[{ service, name: "노션", href }]` (href로 보내면 노션 허용 화면 거쳐 next로 돌아옴). 실제 DB 시험: 끊긴 본인만 1개, 다른 사람 0 (2026-12-09)
  - [x] 화면에 붙이기: 알림(다현)·Profile 서비스 연결(윤진)에서 `getReconnectAlerts`로 "다시 연결" 안내 — 문구·위치는 #5 디자인 확인 후 — PR #16: #5 디자인 확인에서 Profile 서비스 연결에만 "연결 확인 필요 · 다시 연결"로 정함. 알림·홈 안내 띠는 넣지 않음

## 나누는 원칙

모두 개발한다. 다만 **가장 어려운 부분은 민서가 맡는다**: 로그인 세션·보안의 뼈대, DB 표·RLS, 연동 토큰 보관, Gemini 프롬프트·새벽 배치·임베딩, 데이터 함수의 Supabase 연결 구조.
나머지 개발은 제나·윤진·다현이 나눠 맡는다. 민서가 뼈대(로그인, 저장 함수, 데이터 형식)를 먼저 깔고, 그 위에 각자 기능을 붙이는 순서.
처음 PR은 🟢로 프로젝트 구조에 익숙해지고 🟡로 넘어간다. 🔴는 민서.

## 민서 (리드) — 위 "AI"·"DB 표" 칸 포함

- [x] 🔴 ① DB 표 검토 3개 결정 → `schema.sql` 실행, RLS 확인
- [x] 🔴 ① 로그인 뼈대: Supabase Auth 클라이언트·세션 유지·로그인 안 된 사용자 막기 (버튼 연결은 제나) — `src/lib/supabase/`, `src/lib/auth.ts`, `src/proxy.ts`, `/auth/callback`
- [ ] 카카오·구글 공급자가 켜지면: 실제 로그인으로 세션·RLS(내 데이터만 보임) 확인 → `STEADI_REQUIRE_LOGIN=1`을 Vercel 미리보기에 켜기
- [x] 🔴 ② 원본 기록 저장 함수(`raw_records`에 넣기·중복 막기) — `src/lib/records.ts` `saveRawRecords`, 입력 모양 `NewRawRecord`(model.ts)
- [x] 실제 로그인 세션으로 `saveRawRecords` — 시험용(익명) 로그인으로 31개 저장, 다시 저장하면 31개 건너뜀 (2026-12-02)
- [x] 🔴 ② Notion 연동 코드 — 공개 통합 "Steadi" 등록(읽기 전용), `/api/notion/connect` → 콜백 → 토큰 저장(`save_connection`, `002_save_connection.sql` 실행됨) → 고른 페이지 읽기 → `saveRawRecords`
- [x] 노션 연결 실제로 해 보기 — 다현이 구글 로그인으로 온보딩 끝까지 (페이지 3개 → 프로젝트 2개, 2026-12-15, PR #22)
- [x] 노션 다시 읽기(새벽 배치)와 토큰 갱신
- [x] 🔴 ③ 데이터 함수(`src/lib/data.ts`)를 Supabase 조회로 바꾸는 구조 + Project부터 연결 — 로그인했으면 DB, 아니면 가짜 데이터(시연). 조회·변환은 `src/lib/db/`(`session.ts` `dbSession`, `projects.ts`, `format.ts`). 프로젝트 목록·상세 연결
- [x] 실제 DB 전체 흐름 (2026-12-02, 시험용 로그인): 기록 저장 → 내 이름(consents) → 온보딩 묶기 3개 → 첫 정리(카드 7·피드백 2·변경 3) → 홈·프로젝트·커넥션 화면에 실제 데이터 표시. RLS: 다른 사용자는 6개 표 모두 0줄
- [x] 홈 DB 연결: 주요 변경 사항(닫지 않은 것)·스테디 히스토리 — `src/lib/db/home.ts`. 홈 화면은 프로젝트를 색 대신 id로 구분(`HomeProjects`)해서 4번째(보라)·5번째 프로젝트도 이름·색이 맞게 나온다
- [x] 커넥션 DB 연결: 피드백 목록·달력 점·상세 — `src/lib/db/connection.ts`. 피드백마다 자기 상세를 갖게 바꿨고(전엔 상세 하나를 같이 씀), 달력 "오늘"도 실제 오늘(한국 시간)
- [x] 피드백 상세 "노션에서 열기": 근거 기록(`record_ids`) 중 원본 주소가 있는 첫 기록으로 새 탭 연결, 글자는 앱 이름("노션에서 열기"). 카톡처럼 주소가 없으면 링크를 숨김. 노션 외 앱 아이콘은 아직 없어 글자만 (2026-12-09)
- [x] 성장·홈 브리핑 DB 연결 (2026-12-02) — `src/lib/db/growth.ts`
  - 성장 바퀴: 연결된 경험 최신순, 카드마다 이야기 주소 `/growth/connected/<id>` (프로젝트 상세 연결 카드도 같은 주소)
  - 이야기·제안 카드: 그 연결된 경험의 경험 카드 2~3장 + AI가 만든 제안 (프로젝트 색으로 라벨·빛)
  - "성장의 순간으로 저장" → `saveAsMoment` (사용자 권한으로 saved_as_moment만) → 성장의 순간 카테고리별 개수·목록
  - 홈 브리핑: 아직 저장 안 한 최신 연결 3개. "○○님의 경험 사이에서"(프로필 이름, 한글 세 글자는 성 빼고)·"새로운 연결 N가지"·"N개의 프로젝트에서 모인"도 실제 값
  - 실제 DB로 확인: 시험 카드 저장 → 제안 카드 → 성장의 순간 "변화와 적응 1". 시연 화면은 그대로
- [x] 온보딩 시험 페이지 `/dev/onboarding` (로컬 전용, 2026-12-02): 새 시험 사용자 → 기록 저장(+대화방 속 내 이름) → 묶기 → 목표 대화 → 첫 정리를 실제 서버 액션으로. 다현이 온보딩 화면에 AI를 붙일 때 본보기
  - 확인: 프로젝트 3개 4초, 목표 질문·답 1초씩, 첫 정리 3개 18초 → 밴드 5장·마케팅 1장·자소서 0장(기록 2개뿐). 내 이름이 없으면 밴드 단톡방 카드 0장 — 업로드 때 내 이름 묻기(#3·#4)가 꼭 필요
- [x] 다현: 연결된 경험이 0개인 성장 홈 빈 화면 — 지금은 임시 문구 한 줄 ("아직 연결된 경험이 없어요…") — PR #15
- [x] 홈 변경 사항 X → DB에 `dismissed` 저장 (`src/lib/home/actions.ts` `dismissChange`. 시험: 본인만 닫힘, 다른 사람 0줄, 제목 등 다른 칸은 못 바꿈 — 2026-12-09)
- [x] 다현: DB 사용자 홈의 빈 화면 — 브리핑이 없을 때(지금은 칸을 숨김), 히스토리가 없을 때 — PR #15
- [x] **다현** 히스토리 아이콘 AI 대화·사진·스테디(manual) 추가 (지금은 카톡·노션·캘린더·드라이브만 보여서 다른 앱 기록은 빠짐) — PR #17 (`feat/history-icons`)
- [x] 프로젝트 폴더 "저장 경험 N · **N시간**" = 스테디가 마지막으로 감지한 뒤 지난 시간 (가장 최근 경험 카드, 없으면 프로젝트 만든 때). "방금·5분·2시간·3일"
- [x] 다현: DB에서 온 프로젝트·카드가 0개일 때 빈 화면 (프로젝트 상세 묶음 — 지금 "카드 0개 · 생성"처럼 시각 없이 나옴) — PR #15
- [x] 🔴 ③ 프로젝트 묶기·온보딩 목표 대화 Gemini 호출 — `src/lib/ai/` (`gemini.ts` 공통·재시도, `group.ts` `groupProjects`, `goal.ts` `askGoal`·`reflectGoal`). 섞인 시험 기록 31개 → 프로젝트 3개, 잡담 제외 확인
- [x] 온보딩 서버 액션 — `src/lib/onboarding/actions.ts`: `groupMyRecords()`(프로젝트 없는 기록 → AI 묶기 → `projects` 저장, 같은 대화방·페이지 기록도 그 프로젝트로, 색은 기존 프로젝트 다음부터), `askProjectGoal(id)`, `answerProjectGoal(id, ask, answer)`(목표 저장). 실패는 `{ ok: false, error: "login"|"busy"|"no-records"|… }`. 섞인 시험 기록 31개 → 프로젝트 3개, 잡담 2개 제외 확인 (가짜 DB)
- [x] **다현** 온보딩 연결 화면에서 위 액션 부르기 (다현 할 일 6번과 맞추기) — PR #11 (`feat/onboarding-connect`)
- [x] 온보딩 직후 첫 정리 (민서 결정 B): `digestNewProjects(ids)` — 목표 대화 끝에 프로젝트마다 바로 정리, 실패한 건 새벽 배치가 다시. 본인 프로젝트인지 확인한 뒤 secret 키로 씀 (AI 표는 사용자 권한으로 못 써서) → **secret 키 필요**
- [x] **다현** 목표 대화 → "첫 정리 중" 화면 → 완료 (#5 댓글, finding 진행 화면 재사용 제안) — PR #11 (`feat/onboarding-connect`)
- [x] 🔴 ④ 새벽 배치 (AI 정리·노션 다시 읽기, GitHub Actions)
- [x] 🔴 ④ 임베딩, 연결된 경험
- [x] 제나 콘솔 설정 안내서 `docs/team/jena-console.md`
- [ ] 제나에게 Vercel 미리보기 주소 패턴 개인 메시지로 전달 (Supabase Redirect URLs용)
- 계속: PR 리뷰·합치기

## 제나 (로그인 · 카톡 · 동의)

- [ ] 🟢 Supabase Owner 일: 윤진·다현을 `Steadi` 조직에 Developer로 초대 (secret 키 발급·전달은 됨, 2026-12-02)
- [ ] 🟡 Kakao Developers 앱 등록 + Google Cloud OAuth 클라이언트 → Supabase Auth 공급자 설정 (`docs/team/jena-console.md`)
- [x] 🟡 ① 로그인 화면 버튼을 실제 카카오·구글 로그인에 연결, 로그아웃 (민서 로그인 뼈대 위에) — PR #12 합침 (구글 됨, 카카오는 비즈 앱 전환 중)
- [ ] 🟡 ② 카톡 대화 파일 파서를 `src/`로 옮기기 (`scripts/ai/digest.mjs`의 `parseKakao`에서 시작) + 아이폰·안드로이드 내보내기 형식 지원
- [ ] 🟡 ② 카톡 파일 업로드 → 파서 → 민서의 저장 함수로 `raw_records`에 넣기
- [ ] 🟡 ② AI 분석 동의: 화면에서 고른 대화방을 `consents`에 저장, 동의 안 한 기록은 분석에서 빼기
  - [ ] 🔴 대화방 속 내 이름도 `my_name`에 저장 (#4) — 없으면 단톡방 카드 0장 (시험: 0장 → 5장)

## 윤진 (AI 대화 · 사진 · 캘린더)

- [x] 🟢 **윤진** 시험용 가짜 대화 만들기: `scripts/ai/samples/kakao-band.txt`처럼 마케팅 공모전·자기소개서·영어 스터디 각 20~30줄 → `node scripts/ai/digest.mjs [파일]`로 돌려 보기
- [ ] 🟡 ② AI 대화 파일 파서: ChatGPT·Claude 내보내기 파일(JSON)을 읽어 카톡 파서와 같은 모양으로 → 저장 함수로 넣기
  - 동의 방식 (민서 결정, 2026-12-16, PR #18 댓글): 파일 속 대화 목록 → 가져올 대화 체크(기본 전부, 전체 해제) → 동의 한 번. 체크한 대화만 저장. `consents`는 서비스마다 한 줄 (`ai-chat`, 'ChatGPT'·'Claude', `my_name`). 저장·동의·`connections` 켜기는 윤진이 한 서버 액션에서
- [x] 🟡 **윤진** ② 사진 업로드: 사용자가 고른 사진만, 압축해서 Supabase Storage에 (사진 설명 글은 `raw_records`에)
  - 민서와 정함: 기기에서 직접 골라 올림 · AI가 사진을 보고 설명을 쓰고 사용자가 고칠 수 있게 · Storage는 비공개 버킷, 자기 폴더만 올리고 보기 (`supabase/mvp/005_photos.sql` 초안을 PR로, 실행은 민서) · 사진↔기록 연결은 `raw_records`에 새 칸 `media_path` (`model.ts`도 같이)
  - [x] **윤진** 업로드·저장·수정 (PR #10): `uploadPhoto(file, { description, title })` (`src/lib/photos/`) — 긴 변 1600px·webp로 줄여 `photos/<user_id>/`에 올리고 기록 저장, 설명 고치기·지우기. 설명은 비워도 됨(`text = ''`, 사진만 — 새벽에 AI가 채움). 시험 `/dev/photos`. 남은 것: 실제 업로드 화면 위치(다현), 사진 분석 동의(제나), AI 설명 배치(민서 아래 줄)
  - [x] **다현** 사진 올리기 화면: 온보딩 서비스 목록 사진 → 고르기·묶음 이름·설명(선택)·AI 분석 동의 → 올리기 (동의 저장 자리는 제나) — PR `feat/photo-upload-screen`
  - [x] **다현** 사진 고르기에서 HEIC 걸러 내기 (#21 민서 요청 — 크롬은 HEIC를 못 줄여 올리기에서 실패) → 고를 때 빼고 "HEIC 사진 N장은 아직 못 올려요" 안내 (2026-12-16)
  - [ ] **제나** 사진 AI 분석 동의 저장: `src/lib/photos/consent.ts` `savePhotoConsent(title)` 채우기 (consents `photo`·묶음 이름 + connections `photo` on) → `src/lib/photos/screen.ts` `PHOTO_UPLOAD_READY = true`
  - [x] **민서** `005_photos.sql` Supabase 실행 (PR #10 윤진 초안): 비공개 `photos` 버킷·자기 폴더 정책·`raw_records.media_path`+주인 검사. 시험: 남의 폴더·png·공개 주소·남의 경로 모두 막힘 (2026-12-09)
  - [ ] 🔴 **민서** `gemini.ts` 이미지 보내기 옵션 + 새벽 배치 "설명 없는 사진(text = '') → AI 설명 채우기"를 정리 앞에, 정리는 빈 글 기록 건너뛰기
  - [x] **민서** 회원 탈퇴 처리 때 Storage `photos/<user_id>/`도 지우기 — `withdrawAccount` (`src/lib/account/actions.ts`): 사진 파일 → 사용자 삭제(cascade) → 로그아웃. 시험: 내 사진만 지워짐, 기록 cascade (2026-12-10)
  - [x] **민서** 온보딩에서 체크를 끈 프로젝트 지우기 — `removeProjects(ids)` (`src/lib/onboarding/actions.ts`, 기록은 남김). 시험: 남의 프로젝트는 안 지워짐 (2026-12-10)
  - [x] **다현** 찾은 프로젝트 화면에서 "다음"을 누를 때 체크를 끈 프로젝트 id로 `removeProjects` 부르기 (PR #11 질문 1) — PR `feat/remove-unpicked`
  - [ ] **제나** 카카오 비즈 앱 전환 → 이메일 선택 동의 + Supabase "Allow users without an email" (PR #12), 이미 가입한 사람 로그인 → 프로젝트 1개 이상이면 홈
- [ ] 🟡 ⑤ Google 캘린더 일정 읽기 (읽기 전용) → `raw_records`
- [x] 🟡 **윤진** Profile > 서비스 연결: 연결된 서비스 목록 보여 주기·해제 (`connections`)
  - [x] **민서** 연결 해제 함수: 서버 액션 `disconnectService(service)` (`src/lib/connections/actions.ts`) → DB 함수 `disconnect_service`(004, Supabase 실행함). 연결은 `off`로 두고 토큰만 지움, 원본 기록·카드는 남김. 시연은 `{ ok: false, error: "demo" }`. 시험: 본인만 해제, 다른 사람·로그인 안 함 막힘, 다시 연결하면 `on` (2026-12-09)
  - [x] **윤진** 토글로 실제 해제 (PR #9): 끄기 → 확인 창("지금까지 가져온 기록과 경험 카드는 그대로 남아요", Esc·취소면 켜짐 그대로) → `disconnectService`, 실패하면 켜짐으로 되돌리고 안내. 켜기 → 노션은 연결 화면, 연결 방법이 없는 서비스는 "아직 연결할 수 없어요". 시연은 화면에서만. 확인 창은 임시 모양(디자인 확인 #5)
  - [x] **민서** 연결 목록 데이터 함수 `getConnections(next)` → `[{ service, name, status: on·off·error, connectHref? }]`. Profile 서비스 연결과 GNB 앱 아이콘이 같이 쓴다 (지금 둘 다 각자 가짜 목록). 시연은 Profile 가짜 목록과 같은 상태 (2026-12-09)
  - [x] **민서** 시험 페이지 `/dev/onboarding`에 노션 연결 상태 버튼 (끊긴 상태 만들기·연결됨·해제됨) — 노션 키 없이 "연결 확인 필요" 화면 시험
  - [x] **윤진** Profile 서비스 연결·GNB 앱 아이콘을 같은 데이터로: 민서 답(PR #9 댓글)대로 윤진의 `getServiceConnections`(서비스 전체 목록)로 맞춤. GNB는 연결됨(on)만, 없으면 "+"만(누르면 서비스 연결 탭). 시연은 그대로. `getConnections`는 PR #9 합친 뒤 민서가 지움
  - [x] **민서** PR #9 합친 뒤 겹치는 `getConnections`·`serviceConnections.ts` 지움 (`getServiceConnections`로 통일), GNB 아이콘은 마지막 목록을 기억해 페이지를 옮길 때 비지 않게 (2026-12-09)
- [x] 🟡 **윤진** AI 결과 검수표: 카드마다 "기록에 있는 내용인가 / 내가 한 행동인가 / 줄바꿈이 Figma 같은가" — 프롬프트 고칠 근거로

## 다현 (화면)

화면은 데이터 함수(`src/lib/data.ts`)로만 데이터를 받는다. 새 데이터 모양이 필요하면 민서와 `src/lib/model.ts`부터 정한다.

- [x] 🟢 **다현** 문구 (#6): "83% 확신" → "근거 기록 N개" (`project-detail/Cards.tsx`), 온보딩 "기기에서 찾기" → "서비스 연결하기" (`onboarding/data.ts`), 히스토리 "확인하고 있어요" → "확인했어요" + 시간 (`home/data.ts`). "진행중" 칩은 아래 디자인 확인(#5)에서, 확인 창·진행 화면의 '기기' 문구는 온보딩 연결 화면에서
  - [x] **민서** 카드 값 이름 `confidence` → `evidenceCount` (2026-12-04) + 시연 숫자를 예전 확신도(77~96) 대신 근거 기록 3~12개로
- [x] 🟡 **다현** ③ 아직 데이터 함수를 안 거치는 화면 옮기기 (PR #13 (`feat/data-functions`)): 알림(`Notifications.tsx`), 프로필(`Profile.tsx`), 경험 카드 자세히 보기 본문(`ExperienceModal.tsx`) — `src/lib/data.ts`의 기존 함수들을 본보기로
- [x] 🟡 **다현** ② AI 분석 동의 화면, 카톡 파일 업로드 화면 (저장은 제나와 맞추기) — 화면 PR #11, 저장은 제나 (`feat/onboarding-connect`). 주고받는 모양 `src/lib/kakao/upload.ts`, 서버 액션 자리 `src/lib/kakao/actions.ts`(본문은 제나)
  - [x] **다현** "이 대화방에서 나는 누구인가요?" 디자인·화면 (#3) — 동의와 한 화면: 대화방마다 말한 사람 칩에서 나 고르기 → 동의 체크, 동의 안 한 방은 가져오지 않음
- [x] 🟡 **다현** ② 온보딩 연결 화면: 서비스 목록에서 연결 버튼 직접 누르기, 연결 진행 상황·"끝나면 알려드릴게요" — PR #11 (`feat/onboarding-connect`)
- [x] 🟡 **다현** 빈 화면·로딩·오류 (프로젝트·카드·피드백이 없거나 AI가 아직 안 돌았을 때) — PR #15 (`feat/empty-states`)
- [x] 🟡 **다현** 디자인 확인 (#5) — PR #16 (`feat/design-check`) (빈 화면은 `feat/empty-states`): "내일 아침에 정리돼요" 안내, 노션 연결 끊김 → 다시 연결 안내, 브리핑·히스토리·경험 묶음 빈 화면, 히스토리 "진행중" 칩, 애플 로그인 버튼, 피드백 상세 "~에서 열기"(카톡일 때·노션 외 아이콘)
- [x] 🟡 로그아웃·회원 탈퇴 확인 창, 타임라인 단계 직접 고치기, "참석 여부 답하기" → 답장 초안 복사 창
  - [x] **다현** 로그아웃·회원 탈퇴 확인 창 (시안: 430×280, 취소·확인) — PR #14 (`feat/logout-confirm`)
  - [x] **민서** 회원 탈퇴 실제 삭제: `src/lib/account/actions.ts`의 `withdrawAccount` (auth.users 삭제 → cascade, 사진 파일, signOut 후 /onboarding)
  - [x] **민서** 006 (`supabase/mvp/006_steps_edit_change_draft.sql`, 실행함): `projects.steps_edited_at` — 값이 있으면 새벽 정리가 타임라인을 덮어쓰지 않음 · `changes.draft` — 버튼을 누르면 보여 줄 글(답장 초안·조정안·준비 목록), 새벽 AI가 같이 씀, 홈 `Change.draft`로 읽힘. 시험: 고친 프로젝트 steps 그대로·안 고친 건 바뀜, 초안 "7시로 바뀐 거 확인했어요! 토요일 합주 [참석할게요 / 이번엔 어려워요]." (2026-12-14, PR #21 댓글)
  - [x] **다현** 타임라인 단계 직접 고치기 화면 + 저장 (`steps`와 `steps_edited_at = now()`를 같이). 프로젝트 상세 진행 단계 옆 연필(단계 없으면 "타임라인 만들기") → 이름·순서·더하기·빼기·지금 단계 고르기, `src/lib/projects/actions.ts` `saveProjectSteps` (2026-12-16)
  - [x] **다현** 변경 카드 버튼 → 초안 복사 창 (`draft`가 비어 있으면 버튼 숨김 — 예전 카드). 글을 고쳐서 복사, [ ] 고를 말 안내, 홈 시연 카드 6개에도 초안 (2026-12-16)
  - [x] **민서** 로그인한 사용자는 새로고침·링크로 바로 들어와도 온보딩으로 안 보냄 (`OnboardingGate`에 `loggedIn`, 전시용 "새로 열면 온보딩부터"는 로그인 안 한 시연만). 다현이 실제 시험에서 찾음 (2026-12-16)

## 같이

- [ ] 기능이 하나 붙을 때마다 실제 기록을 넣어 카드가 잘 나오는지 확인
- [ ] 핵심 흐름 4번까지 돌면 사용자 5~10명 테스트, 데모 영상
- [ ] 테스트를 다른 사람에게 받을 때 Vercel 미리보기 주소의 로그인 보호 끄기
- [x] 🟡 **윤진** GNB 서비스 아이콘 묶음 → 연결 데이터: 민서 답(PR #9 댓글) — Profile 서비스 연결과 같은 데이터(`getServiceConnections`)로 맞추기, 윤진 담당. 연결됨만 보여 주고 없으면 "+"만, 시연은 그대로 (PR #9). 남은 것: 사진·AI 대화를 목록에 넣는 건 그 기능(윤진 5·3번)이 붙을 때

## 합류 안내 (새 팀원에게 그대로 보내기)

사람별로 합류 안내와 할 일을 합친 파일: `docs/team/jena.md` · `docs/team/yunjin.md` · `docs/team/dahyun.md` — 이 파일 하나만 보내면 된다.

**준비물**
- GitHub 계정 (아이디 알려 주기 → 레포 초대 수락)
- Supabase 계정 (GitHub로 가입 → 가입한 이메일 알려 주기 → 제나가 보낸 초대 메일 수락)
- Node.js 20 이상, Claude Code
- Gemini API 키: https://aistudio.google.com/apikey 에서 각자 발급

**처음 실행**
```
git clone https://github.com/jmseooo/steadi.git
cd steadi
git switch mvp
npm ci
```
`steadi` 폴더에 `.env.local`을 만들고 민서가 따로 보낸 값 2개(`NEXT_PUBLIC_APP_SUPABASE_URL`, `NEXT_PUBLIC_APP_SUPABASE_PUBLISHABLE_KEY`)와 본인 `GEMINI_API_KEY`를 넣는다.
`npm run dev` → http://localhost:3120

**꼭 읽기**: `CLAUDE.md`(작업 규칙, Claude Code가 자동으로 읽음), `docs/mvp-backlog.md`(남은 일·담당)

**규칙**
- 일을 시작하기 전에 백로그 항목에 자기 이름 적기
- `mvp`에서 기능마다 브랜치(`feat/이름`) → PR을 `mvp`로 → 민서 리뷰 후 합침 (`mvp`에 직접 푸시 금지)
- PR 전에 `npx tsc --noEmit`, `npm run lint`, `npm run build` 통과 확인
- 키·비밀번호는 코드·PR·이슈에 절대 쓰지 않는다 (레포 공개)
- 운영 주소(steadi-gold)에 배포하지 않는다 (`--prod` 금지)
