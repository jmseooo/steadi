import "server-only";

import { NOTI_TABS, type NotiList, type NotiTab } from "@/components/notificationData";
import { clock } from "./format";
import type { Db } from "./session";

/** 알림 표 → GNB 알림 탭별 목록 (최신 50개). 시각은 히스토리처럼 오늘이면 "14:00", 아니면 "11.27" */
type Row = { id: string; tab: NotiTab; source: string[]; title: string; desc: string; href: string | null; at: string; read: boolean };

export async function readNotifications({ supabase }: Db): Promise<NotiList> {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, tab, source, title, desc, href, at, read")
    .order("at", { ascending: false })
    .limit(50);
  if (error) throw error;
  const list = Object.fromEntries(NOTI_TABS.map((t) => [t, []])) as unknown as NotiList;
  for (const r of data as Row[]) {
    list[r.tab]?.push({
      id: r.id,
      source: r.source,
      time: clock(r.at),
      title: r.title,
      desc: r.desc,
      ...(!r.read && { unread: true as const }),
      ...(r.href && { href: r.href }),
    });
  }
  return list;
}
