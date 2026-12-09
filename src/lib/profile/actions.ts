"use server";

import type { Profile, ProfileService } from "@/components/profileData";
import { getProfile, getServiceConnections } from "@/lib/data";

/**
 * Profile > 서비스 연결 탭이 열릴 때 부른다. 설정 창은 GNB(클라이언트) 안이라 page.tsx에서 props로 넘길 수 없어서
 * 서버 액션으로 데이터 함수를 부른다. 읽기는 로그인 사용자 권한(RLS)으로 자기 연결만.
 * next: "다시 연결"이 끝나고 돌아올 곳 (지금 보고 있는 페이지). 사이트 안 주소만 받는다
 */
export async function loadServiceConnections(next: string): Promise<ProfileService[]> {
  const safe = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return getServiceConnections(safe);
}

/** GNB 프로필 메뉴·설정 창(프로필·알림 설정 탭)의 이름·이메일·알림 설정. GNB가 처음 그려질 때 한 번 부른다 */
export async function loadProfile(): Promise<Profile> {
  return getProfile();
}
