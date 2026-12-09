import "server-only";

import type { ProfileService } from "@/components/profileData";
import { SOURCE_NAME, type SourceApp } from "@/lib/model";
import type { Db } from "./session";

// 연결 버튼이 보낼 주소. 지금은 노션만 연결 흐름이 있다 (캘린더 등은 연결이 생기면 여기에)
const CONNECT_PATH: Partial<Record<SourceApp, string>> = { notion: "/api/notion/connect" };

/** 내 connections 줄 하나 (연결한 적 없는 서비스는 줄이 없다) */
type MyConnection = { service: SourceApp; name: string; status: "on" | "off" | "error"; connectHref?: string };

/** 내가 연결한 서비스 목록 (연결한 순서). 아래 두 함수가 같이 쓴다 */
async function readConnections({ supabase }: Db, next = "/"): Promise<MyConnection[]> {
  const { data, error } = await supabase.from("connections").select("service, status").order("connected_at");
  if (error) throw error;
  return (data as { service: SourceApp; status: MyConnection["status"] }[]).map((c) => ({
    service: c.service,
    name: SOURCE_NAME[c.service],
    status: c.status,
    ...(CONNECT_PATH[c.service] && { connectHref: `${CONNECT_PATH[c.service]}?next=${encodeURIComponent(next)}` }),
  }));
}

/** 다시 연결이 필요한 서비스 (새벽 정리 때 토큰이 거부돼 status = 'error'가 된 것) */
export type ReconnectAlert = { service: SourceApp; name: string; href: string };

export async function readReconnectAlerts(db: Db, next = "/"): Promise<ReconnectAlert[]> {
  return (await readConnections(db, next))
    .filter((c) => c.status === "error" && c.connectHref)
    .map((c) => ({ service: c.service, name: c.name, href: c.connectHref! }));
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
  const mine = new Map((await readConnections(db, next)).map((c) => [c.service, c.status]));
  return services.map((s): ProfileService => {
    // 연결한 적 없는 서비스도 연결 흐름이 있으면(노션) 켤 때 보낼 주소가 필요해 CONNECT_PATH에서 바로 만든다
    const path = CONNECT_PATH[s.key];
    const href = path && `${path}?next=${encodeURIComponent(next)}`;
    const status = mine.get(s.key);
    if (status === "error" && href) return { ...s, live: true, state: "check", href };
    return { ...s, live: true, state: status === "on" ? "on" : "off", href };
  });
}
