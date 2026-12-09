"use server";

import { revalidatePath } from "next/cache";
import { UUID } from "@/lib/db/format";
import { dbSession } from "@/lib/db/session";

/** 홈 주요 변경 사항 X. 로그인 사용자 권한으로 자기 변경 사항의 dismissed만 바꾼다 (RLS·열 권한). 시연 데이터(id가 UUID 아님)는 화면에서만 닫힌다 */
export async function dismissChange(
  id: string,
): Promise<{ ok: true } | { ok: false; error: "demo" | "not-found" | "failed" }> {
  const db = await dbSession();
  if (!db || !UUID.test(id)) return { ok: false, error: "demo" };
  const { data, error } = await db.supabase.from("changes").update({ dismissed: true }).eq("id", id).select("id");
  if (error) return { ok: false, error: "failed" };
  if (!data.length) return { ok: false, error: "not-found" };
  revalidatePath("/");
  return { ok: true };
}
