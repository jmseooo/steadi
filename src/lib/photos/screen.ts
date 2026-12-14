/*
 * 사진 올리기 화면(다현)과 동의 저장(제나)이 맞추는 모양.
 * 화면: src/components/onboarding/PhotoUpload.tsx · 동의 저장: ./consent.ts · 올리기: ./upload.ts (윤진)
 *
 * 흐름
 *   1) 화면: 사진 고르기 → "어떤 활동의 사진인가요?"(묶음 이름, 꼭) → 사진마다 설명(비워도 됨, 새벽에 AI가 채움) → AI 분석 동의
 *   2) savePhotoConsent(묶음 이름)  동의 저장 + connections 'photo' 켜기. 실패하면 사진을 올리지 않는다
 *   3) 사진마다 uploadPhoto(file, { description, title: 묶음 이름 })
 */

/** 동의 저장이 붙으면 true (그 전엔 서비스 목록 사진 줄이 "준비 중", 화면은 개발 모드 /onboarding?step=photos로만) */
export const PHOTO_UPLOAD_READY = false;

/** 한 번에 고를 수 있는 사진 수 (하나씩 줄여 올리므로 너무 많으면 오래 걸린다) */
export const PHOTO_MAX_COUNT = 20;

export type PhotoConsentResult = { ok: true } | { ok: false; error: "login" | "not-ready" | "failed"; message: string };
