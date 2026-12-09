import "server-only";

import type { ServiceConnection } from "@/components/serviceConnections";
import { SOURCE_NAME, type SourceApp } from "@/lib/model";
import type { Db } from "./session";

// 연결 버튼이 보낼 주소. 지금은 노션만 연결 흐름이 있다 (캘린더 등은 연결이 생기면 여기에)
const CONNECT_PATH: Partial<Record<SourceApp, string>> = { notion: "/api/notion/connect" };

/** 내가 연결한 서비스 목록 (연결한 순서). 연결한 적 없는 서비스는 없다 */
export async function readConnections({ supabase }: Db, next = "/"): Promise<ServiceConnection[]> {
  const { data, error } = await supabase.from("connections").select("service, status").order("connected_at");
  if (error) throw error;
  return (data as { service: SourceApp; status: ServiceConnection["status"] }[]).map((c) => ({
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
