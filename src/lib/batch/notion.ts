import "server-only";

import { NotionAuthError, readNotionRecords, refreshNotionToken } from "@/lib/notion";
import { saveRawRecords } from "@/lib/records";
import type { AdminClient } from "@/lib/supabase/admin";

/*
 * 새벽 배치 0단계: 노션 다시 읽기. AI 정리(digestUser) 전에 돈다.
 * - 지난 동기화 뒤에 고친 페이지만 본문을 읽는다 → 저장 함수가 바뀐 페이지만 덮어쓰고 "안 읽음"으로 돌린다
 * - 토큰이 곧 만료되면 갱신, 연결이 끊겼으면 connections.status = 'error' (화면에서 다시 연결 안내)
 */

const REFRESH_BEFORE_MS = 60 * 60_000; // 만료 1시간 전부터 갱신

export type NotionSync = { status: "none" | "done" | "error" | "auth"; pages?: number; saved?: number; updated?: number; error?: string };

export async function syncNotion(db: AdminClient, userId: string): Promise<NotionSync> {
  const { data: conn, error } = await db
    .from("connections")
    .select("id, status, last_synced_at, connection_secrets(access_token, refresh_token, expires_at)")
    .eq("user_id", userId)
    .eq("service", "notion")
    .maybeSingle();
  if (error) throw error;
  const secret = (Array.isArray(conn?.connection_secrets) ? conn.connection_secrets[0] : conn?.connection_secrets) as
    | { access_token: string; refresh_token: string | null; expires_at: string | null }
    | undefined;
  if (!conn || conn.status === "off" || !secret) return { status: "none" };

  const fail = async (status: "error" | "auth", e: unknown): Promise<NotionSync> => {
    if (status === "auth") await db.from("connections").update({ status: "error" }).eq("id", conn.id);
    return { status, error: (e as { message?: string })?.message ?? String(e) };
  };

  try {
    let token = secret.access_token;
    if (secret.refresh_token && secret.expires_at && new Date(secret.expires_at).getTime() - Date.now() < REFRESH_BEFORE_MS) {
      const t = await refreshNotionToken(secret.refresh_token);
      token = t.access_token;
      const { error: e } = await db
        .from("connection_secrets")
        .update({
          access_token: t.access_token,
          refresh_token: t.refresh_token ?? secret.refresh_token,
          expires_at: t.expires_in ? new Date(Date.now() + t.expires_in * 1000).toISOString() : null,
        })
        .eq("connection_id", conn.id);
      if (e) throw e;
    }

    const started = new Date().toISOString();
    const { pages, records } = await readNotionRecords(token, conn.last_synced_at);
    const saved = await saveRawRecords(records, db, userId);
    await db.from("connections").update({ status: "on", last_synced_at: started }).eq("id", conn.id);

    const changed = saved.saved + saved.updated;
    if (changed > 0) {
      await db.from("history").insert({
        user_id: userId,
        source: "notion",
        text: `노션에서 새로 쓰거나 고친 페이지 ${changed}개를 가져왔어요.`,
      });
    }
    return { status: "done", pages: pages.length, saved: saved.saved, updated: saved.updated };
  } catch (e) {
    return fail(e instanceof NotionAuthError ? "auth" : "error", e);
  }
}
