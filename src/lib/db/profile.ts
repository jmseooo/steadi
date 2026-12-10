import "server-only";

import { ALERT_ITEMS, DEFAULT_ALERTS, type AlertKey, type Profile } from "@/components/profileData";
import type { Db } from "./session";

/** 내 프로필 (profiles 표: 가입할 때 카카오·구글 이름·이메일로 만든 줄). 알림 설정은 저장한 값만 기본값 위에 덮는다 */
export async function readProfile({ supabase, userId }: Db): Promise<Profile> {
  const { data, error } = await supabase.from("profiles").select("name, email, alert_settings").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  const saved = (data?.alert_settings ?? {}) as Partial<Record<AlertKey, unknown>>;
  const alerts = { ...DEFAULT_ALERTS };
  for (const { key } of ALERT_ITEMS) if (typeof saved[key] === "boolean") alerts[key] = saved[key];
  return { name: data?.name ?? "", email: data?.email ?? "", alerts };
}
