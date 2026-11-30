import "server-only";

import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/**
 * 새벽 배치 전용. secret 키로 RLS를 건너뛰어 모든 사용자의 줄을 읽고 쓴다.
 * 화면·서버 액션에서는 쓰지 않는다 (사용자 요청에는 server.ts의 createClient).
 * 키는 제나(Owner)가 발급 → 서버 환경변수 SUPABASE_SECRET_KEY로만 (NEXT_PUBLIC_ 금지)
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !key) throw new Error("SUPABASE_SECRET_KEY가 없어요 (새벽 배치용 서버 환경변수)");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type AdminClient = ReturnType<typeof createAdminClient>;
