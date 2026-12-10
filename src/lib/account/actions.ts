"use server";

/*
 * 회원 탈퇴 (서버 액션). 화면(GNB 확인 창)이 부른다.
 * 실제 삭제는 아직 없다: auth.users를 지우면 모든 표가 cascade로 지워지지만(supabase/mvp/schema.sql),
 * 사용자 삭제는 secret 키(관리자 클라이언트)가 필요하고 Storage photos/<user_id>/도 따로 지워야 해서 민서가 붙인다.
 * 붙이면: 로그인 사용자 확인 → 사진 파일 삭제 → auth.users 삭제 → signOut → redirect("/onboarding")
 */
export type WithdrawResult = { ok: false; reason: "not-ready" | "error"; message: string };

export async function withdrawAccount(): Promise<WithdrawResult> {
  return { ok: false, reason: "not-ready", message: "회원 탈퇴는 아직 준비 중이에요. 조금만 기다려 주세요" };
}
