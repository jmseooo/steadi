"use server";

import { revalidatePath } from "next/cache";
import { UUID } from "@/lib/db/format";
import { dbSession } from "@/lib/db/session";

/** 연결된 경험 이야기 끝 "성장의 순간으로 저장". 로그인 사용자 권한으로 자기 카드의 saved_as_moment만 바꾼다 (RLS·열 권한) */
export async function saveAsMoment(
  id: string,
): Promise<
  { ok: true } | { ok: false; error: "login" | "not-found" | "failed" }
> {
  const db = await dbSession();
  if (!db) return { ok: false, error: "login" };
  if (!UUID.test(id)) return { ok: false, error: "not-found" };
  const { data, error } = await db.supabase
    .from("connected_cards")
    .update({ saved_as_moment: true })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, error: "failed" };
  if (!data.length) return { ok: false, error: "not-found" };
  revalidatePath("/growth");
  revalidatePath("/");
  return { ok: true };
}
