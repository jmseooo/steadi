"use server";

import type { PhotoConsentResult } from "./screen";

/*
 * 사진 AI 분석 동의 저장 — 자리만 잡아 둔 것. 본문은 제나가 채운다 (동의 저장 담당).
 * 화면(src/components/onboarding/PhotoUpload.tsx)은 사진을 올리기 전에 이 함수를 먼저 부르고,
 * 실패하면 사진을 하나도 올리지 않는다 (동의 없이 올린 사진을 새벽 배치가 읽지 않게).
 * 채운 뒤 ./screen.ts의 PHOTO_UPLOAD_READY를 true로 → 온보딩 서비스 목록 사진 줄에 "사진 올리기" 버튼이 나온다.
 *
 * 채울 것 (카톡 saveKakaoFiles의 consents·connections 부분과 같은 모양)
 * - 로그인 확인 (getCurrentUser) → 없으면 { ok: false, error: "login" }
 * - consents upsert (user_id, source 'photo', source_title = title) — 같은 묶음 이름이면 한 줄, revoked_at은 비우기
 * - connections 'photo' on (서비스 목록·Profile에 "연결됨"으로 보이게)
 */

export async function savePhotoConsent(title: string): Promise<PhotoConsentResult> {
  void title;
  return { ok: false, error: "not-ready", message: "사진 올리기는 아직 준비 중이에요." };
}
