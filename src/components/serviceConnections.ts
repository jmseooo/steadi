import type { SourceApp } from "@/lib/model";

// 서비스 연결 목록. 화면(Profile 서비스 연결·GNB 앱 아이콘)은 lib/data의 getConnections로 받는다
export type ServiceConnection = {
  service: SourceApp;
  name: string; // "노션", "카카오톡" (SOURCE_NAME)
  /** on 연결됨 · off 연결 해제됨 · error 연결 확인 필요(노션이 거부함 → 다시 연결) */
  status: "on" | "off" | "error";
  /** 연결·다시 연결 버튼이 보낼 주소 (연결 흐름이 있는 서비스만. 지금은 노션) */
  connectHref?: string;
};

// 시연(로그인 안 함)용 — 지금 Profile 서비스 연결 화면의 가짜 목록과 같은 상태
export const DEMO_CONNECTIONS: ServiceConnection[] = [
  { service: "kakao", name: "카카오톡", status: "on" },
  { service: "notion", name: "노션", status: "on" },
  { service: "calendar", name: "캘린더", status: "on" },
  { service: "drive", name: "Google Drive", status: "off" },
  { service: "slack", name: "Slack", status: "error" },
];
