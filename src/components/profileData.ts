import type { SourceApp } from "@/lib/model";

/*
 * Profile > 서비스 연결 탭의 데이터 모양과 시연(로그인 안 함)용 목록.
 * 화면은 데이터 함수 getServiceConnections(src/lib/data.ts)로만 받는다.
 * Profile.tsx는 "use client"라 서버의 데이터 함수가 쓸 가짜 목록은 여기(일반 파일)에 둔다.
 */

export type ProfileService = {
  key: SourceApp; // connections.service, 아이콘 /assets/profile/svc-<key>.png
  name: string; // 화면에 보일 이름 (Figma 그대로 "Notion")
  medium?: true; // 이름 글자 굵기 (Figma 그대로)
  state: "on" | "off" | "check"; // 연결됨 / 연결 해제됨 / 연결 확인 필요
  live?: true; // 로그인한 사용자의 실제 연결 (없으면 시연 목록 → 토글은 화면에서만 바뀐다)
  // 그 서비스 연결 화면 주소 (로그인했고 연결 흐름이 있는 서비스만, 지금은 노션). 끝나면 지금 페이지로 돌아온다.
  // 끊긴 연결은 "다시 연결" 버튼이, 꺼진 연결은 토글을 켤 때 이 주소로 보낸다. 없으면 아직 연결할 수 없는 서비스
  href?: string;
};

// 연결할 수 있는 서비스 전체. 로그인 안 했으면 이 목록 그대로 보여 준다 (전시 시연)
export const SERVICES: ProfileService[] = [
  { key: "kakao", name: "카카오톡", medium: true, state: "on" },
  { key: "notion", name: "Notion", state: "on" },
  { key: "calendar", name: "캘린더", medium: true, state: "on" },
  { key: "drive", name: "Google Drive", state: "off" },
  { key: "slack", name: "Slack", state: "check" },
];

// ─── 프로필 메뉴·프로필 탭·알림 설정 탭 (getProfile) ───

// 알림 설정 탭의 항목. 글자는 화면 문구라 여기 고정, 켜고 끈 값만 데이터(profiles.alert_settings)
export const ALERT_ITEMS = [
  { key: "change", title: "프로젝트 주요 변경", desc: "일정이나 진행 조건 등 프로젝트에 영향을 주는 변화를 찾으면 알려드려요" },
  { key: "connected", title: "새로운 경험 연결", desc: "여러 경험에서 비슷한 행동 방식을 발견하면 알려드려요" },
  { key: "feedback", title: "새로운 피드백", desc: "연결한 서비스에서 프로젝트 관련 피드백을 찾으면 알려드려요" },
] as const;
export type AlertKey = (typeof ALERT_ITEMS)[number]["key"];

export type Profile = { name: string; email: string; alerts: Record<AlertKey, boolean> };

// 처음 켜 둔 알림 (저장한 값이 없는 항목은 이 값)
export const DEFAULT_ALERTS: Record<AlertKey, boolean> = { change: true, connected: true, feedback: false };

// 시연(로그인 안 함)용 프로필
export const PROFILE: Profile = { name: "김다은", email: "Steadi20261027@gmail.com", alerts: DEFAULT_ALERTS };
