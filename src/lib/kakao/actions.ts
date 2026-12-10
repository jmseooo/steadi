"use server";

import type { KakaoChoice, KakaoPreview, KakaoSaved } from "./upload";

/*
 * 카톡 파일 올리기 서버 액션 — 자리만 잡아 둔 것. 본문은 제나가 채운다 (이슈 #4, 모양은 ./upload.ts).
 * 화면(KakaoUpload.tsx)은 이미 이 두 함수를 부른다. 채운 뒤 upload.ts의 KAKAO_UPLOAD_READY를 true로.
 *
 * 채울 것
 * - previewKakaoFiles: 로그인 확인 → form.getAll("files")를 텍스트로 읽어 parseKakao → 방별로 묶어 KakaoRoom[]
 *   (전에 고른 이름·동의는 consents에서 읽어 myName·agreed로)
 * - saveKakaoFiles: 다시 읽어 파싱 → choices 중 agreed && myName인 방만 saveRawRecords →
 *   consents upsert (user_id, 'kakao', title, my_name) → connections 'kakao' on
 */

const notReady = { ok: false as const, error: "not-ready" as const, message: "카카오톡 파일 올리기는 아직 준비 중이에요." };

export async function previewKakaoFiles(form: FormData): Promise<KakaoPreview> {
  void form;
  return notReady;
}

export async function saveKakaoFiles(form: FormData, choices: KakaoChoice[]): Promise<KakaoSaved> {
  void form;
  void choices;
  return notReady;
}
