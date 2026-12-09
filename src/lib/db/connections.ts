import "server-only";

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
