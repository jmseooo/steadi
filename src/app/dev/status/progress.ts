/*
 * 진행 현황판(/dev/status)의 "누가 무엇을 어디까지" — 민서가 PR을 합칠 때마다 고친다.
 * 코드로 알 수 있는 것(카톡·사진 올리기 준비됨 등)은 page.tsx가 실제 값으로 덮어쓴다.
 * 내 계정에 실제로 데이터가 들어갔는지는 page.tsx가 DB에서 센다 (live 키).
 */

export type State = "done" | "doing" | "todo";
export type Part = { label: string; who: string; state: State; note?: string };
export type Live =
  | "login"
  | "records"
  | "projects"
  | "goals"
  | "cards"
  | "screens"
  | "nightly";
export type Step = { title: string; desc: string; parts: Part[]; live: Live };

export const UPDATED = "2026-12-16";

export const FLOW: Step[] = [
  {
    title: "로그인",
    desc: "카카오·구글로 가입하고 들어오기",
    live: "login",
    parts: [
      { label: "구글 로그인", who: "제나", state: "done" },
      { label: "카카오 로그인", who: "제나", state: "doing", note: "카카오 비즈 앱 전환 중 (PR #12)" },
      { label: "로그아웃·회원 탈퇴", who: "다현·민서", state: "done" },
    ],
  },
  {
    title: "기록 가져오기",
    desc: "서비스를 연결하거나 파일을 올려 원본 기록 저장",
    live: "records",
    parts: [
      { label: "노션 연결", who: "민서", state: "done" },
      { label: "카톡 올리기 화면", who: "다현", state: "done" },
      { label: "카톡 파서", who: "제나", state: "doing", note: "PR #1 — 아이폰·맥 형식 받음" },
      { label: "카톡 저장·동의", who: "제나", state: "todo", note: "saveKakaoFiles" },
      { label: "사진 화면·올리기", who: "다현·윤진", state: "done", note: "HEIC는 고를 때 걸러 냄 (#25)" },
      { label: "사진 동의 저장", who: "제나", state: "todo", note: "savePhotoConsent" },
      { label: "AI 대화 파서", who: "윤진", state: "doing", note: "PR #18" },
      { label: "구글 캘린더", who: "윤진", state: "todo" },
    ],
  },
  {
    title: "AI 프로젝트 묶기",
    desc: "기록을 읽고 프로젝트로 나누기 · 끈 프로젝트 지우기",
    live: "projects",
    parts: [
      { label: "묶기", who: "민서", state: "done" },
      { label: "찾은 프로젝트 화면", who: "다현", state: "done" },
    ],
  },
  {
    title: "목표 대화",
    desc: "프로젝트마다 목표를 한 번 묻기",
    live: "goals",
    parts: [{ label: "목표 대화", who: "민서·다현", state: "done" }],
  },
  {
    title: "첫 정리",
    desc: "온보딩 끝에 경험 카드·피드백·변경 사항 바로 만들기",
    live: "cards",
    parts: [{ label: "첫 정리", who: "민서·다현", state: "done" }],
  },
  {
    title: "화면에 보이기",
    desc: "홈·프로젝트·커넥션·성장이 내 데이터로",
    live: "screens",
    parts: [
      { label: "홈·프로젝트·커넥션·성장", who: "민서·다현", state: "done" },
      { label: "빈 화면·로딩·오류", who: "다현", state: "done" },
      { label: "타임라인 직접 고치기", who: "다현", state: "done" },
      { label: "변경 카드 초안 복사 창", who: "다현", state: "done" },
    ],
  },
  {
    title: "새벽 정리",
    desc: "매일 새벽 3시: 노션 다시 읽기 → 정리 → 연결된 경험",
    live: "nightly",
    parts: [
      { label: "정리·노션 다시 읽기·연결된 경험", who: "민서", state: "done" },
      { label: "사진 AI 설명", who: "민서", state: "todo", note: "사진 동의 저장 뒤" },
    ],
  },
];
