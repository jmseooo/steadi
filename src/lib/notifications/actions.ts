"use server";

import type { NotiList } from "@/components/notificationData";
import { getNotifications } from "@/lib/data";

/**
 * GNB 알림 목록. GNB(클라이언트)는 page.tsx에서 props를 받지 않아 서버 액션으로 데이터 함수를 부른다
 * (서비스 연결의 loadServiceConnections와 같은 방식). 읽기는 로그인 사용자 권한(RLS)으로 자기 알림만
 */
export async function loadNotifications(): Promise<NotiList> {
  return getNotifications();
}
