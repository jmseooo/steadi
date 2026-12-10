/*
 * GNB 알림의 데이터 모양과 시연(로그인 안 함)용 목록.
 * 화면은 데이터 함수 getNotifications(src/lib/data.ts)로만 받는다 (GNB 안이라 서버 액션 loadNotifications로).
 * Notifications.tsx는 "use client"라 서버의 데이터 함수가 쓸 가짜 목록은 여기(일반 파일)에 둔다.
 */

export const NOTI_TABS = ["스테디", "프로젝트", "시스템"] as const;
export type NotiTab = (typeof NOTI_TABS)[number];

// 출처(source)는 [앱 이름, 세부, 앱 이름, 세부…] 순서. 앱 이름은 Regular, 세부는 Medium
export type Noti = { id: string; source: string[]; time: string; title: string; desc: string; unread?: true; href?: string };
export type NotiList = Record<NotiTab, Noti[]>;

export const NOTIS: NotiList = {
  스테디: [
    {
      id: "s1",
      source: ["Notion", "‘전략안’ &", "Discord", "‘공연 준비’ 채널"],
      time: "14:00",
      title: "성장의 순간 감지",
      desc: "비슷한 순간이 예전에도 있었어요",
      unread: true,
    },
    { id: "s2", source: ["Discord", "‘공연 준비’ 채널"], time: "2일전", title: "새 경험 카드 생성", desc: "새로운 경험 카드가 생성되었어요", unread: true },
    { id: "s3", source: ["Notion", "‘마케팅 아이디어’"], time: "7일 전", title: "방향 이탈 감지", desc: "비슷한 순간이 예전에도 있었어요", unread: true },
    { id: "s4", source: ["Discord", "‘공연 준비’ 채널"], time: "9/29", title: "피드백 감지", desc: "프로젝트 피드백이 도착했어요", unread: true },
  ],
  프로젝트: [
    { id: "p1", source: ["Google Drive", "‘밴드동아리’ 사진첩"], time: "어제", title: "사진 기록", desc: "밴드 공연 사진이 새롭게 쌓였어요", unread: true },
    {
      id: "p2",
      source: ["Notion", "‘공모전’ 워크스페이스"],
      time: "7일 전",
      title: "프로젝트 문서 생성",
      desc: "새로운 프로젝트 문서가 생성되었어요",
      unread: true,
    },
    { id: "p3", source: ["Calendar", "‘공모전’"], time: "10/15", title: "일정 마감", desc: "오늘 마감 예정인 주요 작업이 있어요" },
    { id: "p4", source: ["Discord", "‘공연 준비’ 채널"], time: "10/1", title: "팀원 변동", desc: "밴드 프로젝트에서 팀원 변동이 생겼어요" },
  ],
  시스템: [
    { id: "y1", source: ["Notion", "연결 일시 해제"], time: "3일전", title: "권한 만료", desc: "노션 연결이 일시적으로 해제되었어요", unread: true },
    { id: "y2", source: ["Discord", "데이터 동기화 지연"], time: "10/1", title: "동기화 지연", desc: "디스코드 데이터 동기화가 지연되고 있어요" },
    { id: "y3", source: ["Steadi", "의 새로운 기능 업데이트"], time: "9/30", title: "기능 업데이트", desc: "스테디의 새로운 기능이 업데이트 되었어요" },
  ],
};
