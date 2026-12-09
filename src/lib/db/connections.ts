import "server-only";

import type { ProfileService } from "@/components/profileData";
import { SOURCE_NAME, type SourceApp } from "@/lib/model";
import type { Db } from "./session";

/** 다시 연결이 필요한 서비스 (새벽 정리 때 토큰이 거부돼 status = 'error'가 된 것) */
export type ReconnectAlert = { service: SourceApp; name: string; href: string };

// 다시 연결 버튼이 보낼 주소. 지금은 노션만 연결 흐름이 있다 (다른 서비스는 연결이 생기면 여기에)
const CONNECT_PATH: Partial<Record<SourceApp, string>> = { notion: "/api/notion/connect" };

export async function readReconnectAlerts({ supabase }: Db, next = "/"): Promise<ReconnectAlert[]> {
  const { data, error } = await supabase.from("connections").select("service").eq("status", "error");
  if (error) throw error;
  return (data as { service: SourceApp }[])
    .filter((c) => CONNECT_PATH[c.service])
    .map((c) => ({ service: c.service, name: SOURCE_NAME[c.service], href: `${CONNECT_PATH[c.service]}?next=${encodeURIComponent(next)}` }));
}

/**
 * Profile 서비스 연결 탭: 서비스 목록마다 내 connections 줄을 찾아 상태를 정한다.
 * - status = 'on' → 켜짐 ("연결됨")
 * - 다시 연결이 필요한 것(readReconnectAlerts와 같은 기준) → "연결 확인 필요" + "다시 연결"(href, 끝나면 next로)
 * - 그 밖(줄 없음·'off', 다시 연결할 방법이 아직 없는 'error') → 꺼짐 ("연결 해제됨").
 *   연결 흐름이 있는 서비스(노션)는 href에 연결 주소를 붙여 토글을 켜면 그리로 보낸다
 * live: 실제 연결이라는 표시 (시연 목록과 구분해 토글이 DB를 바꾸게)
 */
export async function readServiceConnections(db: Db, services: ProfileService[], next = "/"): Promise<ProfileService[]> {
  const [{ data, error }, alerts] = await Promise.all([
    db.supabase.from("connections").select("service, status"),
    readReconnectAlerts(db, next),
  ]);
  if (error) throw error;
  const on = new Set((data as { service: SourceApp; status: string }[]).filter((c) => c.status === "on").map((c) => c.service));
  const reconnect = new Map(alerts.map((a) => [a.service, a.href]));
  return services.map((s): ProfileService => {
    const href = reconnect.get(s.key);
    if (href) return { ...s, live: true, state: "check", href };
    const path = CONNECT_PATH[s.key];
    return {
      ...s,
      live: true,
      state: on.has(s.key) ? "on" : "off",
      href: path && `${path}?next=${encodeURIComponent(next)}`,
    };
  });
}
