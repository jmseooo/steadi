/*
 * 카톡 파일 올리기 — 화면(다현)과 저장(제나)이 맞추는 데이터 모양 (이슈 #3·#4).
 * 화면: src/components/onboarding/KakaoUpload.tsx
 * 서버 액션: src/lib/kakao/actions.ts (본문은 제나가 채운다)
 *
 * 흐름
 *   1) previewKakaoFiles(파일들)       파일을 읽기만 해서 대화방 목록을 돌려준다 (저장 안 함)
 *   2) 화면: 대화방마다 "이 방에서 나는 누구인가요?" + AI 분석 동의
 *   3) saveKakaoFiles(파일들, 고른 값)  동의한 방만 raw_records에 저장 + consents(my_name) 저장 + connections 'kakao' 켜기
 *      동의 안 한 방은 아무것도 저장하지 않는다. 파일은 서버에 남기지 않고 2)에서 다시 보낸 것을 한 번 더 읽는다
 */

/** 파일 하나 = 대화방 하나. 같은 방 파일을 여러 개 올리면 한 방으로 합친다 */
export type KakaoRoom = {
  title: string; // 대화방 이름 (consents.source_title, raw_records.source_title)
  messages: number; // 메시지 수
  from: string; // 첫 메시지 시각 (ISO)
  to: string; // 마지막 메시지 시각 (ISO)
  authors: { name: string; messages: number }[]; // 말한 사람, 말을 많이 한 순
  myName?: string; // 전에 이 방에서 고른 내 이름 (consents.my_name). 있으면 화면이 미리 골라 둔다
  agreed?: boolean; // 전에 동의한 방 (consents 줄이 있고 revoked_at이 비어 있음)
};

/** 화면에서 대화방마다 고른 값 */
export type KakaoChoice = { title: string; myName: string; agreed: boolean };

export type KakaoFail = {
  ok: false;
  error: "login" | "not-ready" | "bad-file" | "too-big" | "failed";
  message: string; // 화면에 그대로 보여 줄 문구
};

export type KakaoPreview = { ok: true; rooms: KakaoRoom[] } | KakaoFail;
export type KakaoSaved = { ok: true; rooms: number; saved: number } | KakaoFail; // saved = 새로 저장한 기록 수

/** 화면이 FormData에 파일을 넣는 이름 (form.getAll(KAKAO_FILES)) */
export const KAKAO_FILES = "files";
/**
 * 한 번에 올릴 수 있는 파일 크기 합. 서버 액션 본문은 기본 1MB까지라 그 안쪽으로 둔다.
 * 긴 단톡방은 더 클 수 있어, 늘리려면 next.config.ts의 serverActions.bodySizeLimit도 같이 (Vercel 함수 본문은 4.5MB까지)
 */
export const KAKAO_MAX_BYTES = 900 * 1024;

/**
 * 저장이 붙으면 true로 (제나). false인 동안 서비스 목록의 카카오톡은 "준비 중"이고,
 * 화면은 개발 모드에서 /onboarding?step=kakao 로만 열린다
 */
export const KAKAO_UPLOAD_READY = false;
