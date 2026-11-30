import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type Db = { supabase: Awaited<ReturnType<typeof createClient>>; userId: string };

/**
 * 데이터 함수가 DB를 읽을지 정한다.
 * 로그인했으면 그 사용자 권한의 클라이언트(RLS로 자기 데이터만), 아니면 null → 가짜 데이터(전시 시연 화면)를 보여 준다.
 * 로그인이 꼭 필요해지면(STEADI_REQUIRE_LOGIN=1) 로그인 안 한 사용자는 proxy가 먼저 /onboarding으로 보낸다.
 */
export async function dbSession(): Promise<Db | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { supabase, userId } : null;
}
