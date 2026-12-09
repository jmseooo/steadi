"use server";

import type { ProfileService } from "@/components/profileData";
import { getServiceConnections } from "@/lib/data";

/**
 * Profile > 서비스 연결 탭이 열릴 때 부른다. 설정 창은 GNB(클라이언트) 안이라 page.tsx에서 props로 넘길 수 없어서
 * 서버 액션으로 데이터 함수를 부른다. 읽기는 로그인 사용자 권한(RLS)으로 자기 연결만.
 */
export async function loadServiceConnections(): Promise<ProfileService[]> {
  return getServiceConnections();
}
