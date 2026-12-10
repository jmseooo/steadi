"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

/*
 * 회원 탈퇴 (서버 액션). 화면(GNB 확인 창)이 부른다.
 * 1) 로그인 사용자 확인 2) Storage photos/<user_id>/ 사진 파일 삭제 (DB cascade는 파일을 안 지움)
 * 3) auth.users 삭제 → 모든 표가 cascade로 지워짐 (supabase/mvp/schema.sql) 4) 세션 쿠키 지우고 /onboarding으로
 * 사용자 삭제는 secret 키가 필요해 관리자 클라이언트를 쓴다 — 지우는 대상은 언제나 로그인한 본인 id뿐
 */
export type WithdrawResult = { ok: false; reason: "not-ready" | "error"; message: string };

const PHOTOS = "photos";

export async function withdrawAccount(): Promise<WithdrawResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "error", message: "로그인한 뒤에 탈퇴할 수 있어요" };

  try {
    const admin = createAdminClient();
    // 사진 파일: 내 폴더를 100개씩 지운다 (지운 만큼 목록이 줄어서 매번 처음부터)
    for (;;) {
      const { data: files, error } = await admin.storage.from(PHOTOS).list(user.id, { limit: 100 });
      if (error) throw error;
      if (!files?.length) break;
      const { error: rmError } = await admin.storage.from(PHOTOS).remove(files.map((f) => `${user.id}/${f.name}`));
      if (rmError) throw rmError;
    }
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
  } catch (e) {
    console.error("회원 탈퇴 실패", e);
    return { ok: false, reason: "error", message: "탈퇴하지 못했어요. 잠시 뒤 다시 시도해 주세요" };
  }

  // 사용자는 이미 지워졌다. 남은 세션 쿠키만 지운다 (실패해도 계정은 없음)
  await (await createClient()).auth.signOut().catch(() => {});
  redirect("/onboarding");
}
