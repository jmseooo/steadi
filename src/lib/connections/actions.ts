"use server";

import { revalidatePath } from "next/cache";
import { dbSession } from "@/lib/db/session";
import type { SourceApp } from "@/lib/model";

/**
 * 서비스 연결 해제 (Profile > 서비스 연결의 "연결 해제" 버튼에서 부른다).
 * 연결은 "꺼짐"으로 두고 접근 토큰은 바로 지운다. 지금까지 가져온 원본 기록·경험 카드는 남는다.
 * 토큰은 브라우저 권한으로 못 지우게 막혀 있어 DB 함수 disconnect_service(004)로만 지운다.
 * 시연(로그인 안 함)은 DB를 건드리지 않고 { ok: false, error: "demo" } — 화면에서만 바꾸면 된다.
 */
export async function disconnectService(
  service: SourceApp,
): Promise<{ ok: true } | { ok: false; error: "demo" | "not-connected" | "failed" }> {
  const db = await dbSession();
  if (!db) return { ok: false, error: "demo" };
  const { data, error } = await db.supabase.rpc("disconnect_service", { p_service: service });
  if (error) return { ok: false, error: "failed" };
  if (!data) return { ok: false, error: "not-connected" };
  revalidatePath("/", "layout");
  return { ok: true };
}
