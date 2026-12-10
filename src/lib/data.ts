import type { ConnectionData } from "@/components/connectionData";
import { DOTS, FEEDBACKS, PROJECTS as CONNECTION_PROJECTS } from "@/components/connectionData";
import { GROWTH_CARDS, type GrowthCard } from "@/components/growth/growthCards";
import { MOMENTS, momentCards, type Moment } from "@/components/growth/moments";
import { DEFAULT_STORY, STORIES, storySlugFor, SUGGESTIONS, type Story, type Suggestion } from "@/components/growth/stories";
import { BRIEFINGS, CHANGES, HISTORY, HOME_PROJECTS, type BriefingItem, type Change, type HistoryItem, type HomeProjects } from "@/components/home/data";
import type { ConnectedCardData } from "@/components/project-detail/Cards";
import { EXPERIENCE_SAMPLE, PROJECT_DETAILS, PROJECT_LIST, type ProjectDetailData, type ProjectListItem } from "@/components/project-detail/data";
import { readConnection } from "@/lib/db/connection";
import { NOTIS, type NotiList } from "@/components/notificationData";
import { PROFILE, SERVICES, type Profile, type ProfileService } from "@/components/profileData";
import { readReconnectAlerts, readServiceConnections, type ReconnectAlert } from "@/lib/db/connections";
import { readBriefings, readCallName, readGrowthCards, readMoment, readMoments, readStory } from "@/lib/db/growth";
import { readHome } from "@/lib/db/home";
import { readNotifications } from "@/lib/db/notifications";
import { readProfile } from "@/lib/db/profile";
import { listProjects, readProject } from "@/lib/db/projects";
import { dbSession } from "@/lib/db/session";

/*
 * 화면이 데이터를 받는 유일한 입구. 각 화면의 page.tsx가 여기 함수를 불러 화면 컴포넌트에 넘긴다.
 * 로그인했으면 DB(lib/db/)를 읽고, 아니면 components/ 아래 가짜 데이터(전시 시연)를 돌려준다.
 * 함수 속만 Supabase 조회로 바꾸고(DB 줄 → 화면 타입 변환은 lib/db/) 화면 코드는 건드리지 않는다.
 * DB로 옮긴 것: 프로젝트 목록·상세, 홈(브리핑·변경 사항·히스토리), 성장(연결된 경험·이야기·제안·성장의 순간), 커넥션(피드백)
 * GNB의 알림·프로필도 여기를 거친다 (GNB는 클라이언트라 서버 액션 lib/notifications·lib/profile이 부른다).
 * 아직 여기로 안 옮긴 것: 온보딩, 성장 그림 미리 받기(GrowthPreload)
 */

// 이야기가 있는 연결된 경험 카드에 자세히 보기 주소를 붙인다
const withStoryHref = <T extends ConnectedCardData>(card: T): T => {
  const slug = storySlugFor(card.title);
  return slug ? { ...card, href: `/growth/connected/${slug}` } : card;
};

// ─── 홈 ───

export type HomeData = {
  briefings: BriefingItem[];
  name: string; // 브리핑 "○○님의 경험 사이에서" (없으면 "내 경험 사이에서")
  changes: Change[];
  history: HistoryItem[];
  projects: HomeProjects; // 변경 사항·히스토리의 project 열쇠 → 이름·색
};

export async function getHomeData(): Promise<HomeData> {
  const db = await dbSession();
  if (db) {
    const [briefings, name, home] = await Promise.all([readBriefings(db), readCallName(db), readHome(db)]);
    return { briefings, name, ...home };
  }
  return { briefings: BRIEFINGS, name: "다은", changes: CHANGES, history: HISTORY, projects: HOME_PROJECTS };
}

// ─── 프로젝트 ───

export async function getProjects(): Promise<ProjectListItem[]> {
  const db = await dbSession();
  return db ? listProjects(db) : PROJECT_LIST;
}

export async function getProjectDetail(id: string): Promise<ProjectDetailData | undefined> {
  const db = await dbSession();
  if (db) return readProject(db, id);
  const project = PROJECT_DETAILS[id];
  if (!project) return undefined;
  // 시연 경험 카드는 자세히 보기 본문이 시안 하나뿐이라 모두 같은 본문
  const withDetail = <T extends object>(card: T) => ({ ...card, detail: EXPERIENCE_SAMPLE });
  return {
    ...project,
    connected: project.connected.map(withStoryHref),
    experiences: project.experiences.map(withDetail),
    bundles: { ...project.bundles, experience: { ...project.bundles.experience, cards: project.bundles.experience.cards.map(withDetail) } },
  };
}

// ─── 성장 ───

export async function getGrowthCards(): Promise<GrowthCard[]> {
  const db = await dbSession();
  return db ? readGrowthCards(db) : GROWTH_CARDS.map(withStoryHref);
}

export async function getMoments(): Promise<Moment[]> {
  const db = await dbSession();
  return db ? readMoments(db) : MOMENTS;
}

export async function getMoment(slug: string): Promise<{ moment: Moment; cards: ConnectedCardData[] } | undefined> {
  const db = await dbSession();
  if (db) return readMoment(db, slug);
  const moment = MOMENTS.find((m) => m.slug === slug);
  return moment && { moment, cards: momentCards(moment) };
}

/** 연결된 경험 이야기와 끝에 보여 줄 제안 카드. 시연은 이야기 이름(slug), DB는 연결된 경험 id */
export async function getStory(slug: string): Promise<{ story: Story; suggestions: Suggestion[] } | undefined> {
  const db = await dbSession();
  if (db) return readStory(db, slug);
  const story = STORIES[slug];
  return story && { story, suggestions: SUGGESTIONS };
}

/** 이야기가 없는 카드가 여는 기본 이야기 (/growth/connected) */
export async function getDefaultStory(): Promise<Story> {
  return DEFAULT_STORY;
}

/** 미리 만들어 둘 시연 이야기 주소 (DB 이야기는 들어올 때 만든다) */
export async function getStorySlugs(): Promise<string[]> {
  return Object.keys(STORIES);
}

/** 기본 이야기(/growth/connected) 끝에 보여 줄 제안 카드 */
export async function getSuggestions(): Promise<Suggestion[]> {
  return SUGGESTIONS;
}

// ─── 커넥션 ───

export async function getConnectionData(): Promise<ConnectionData> {
  const db = await dbSession();
  if (db) return readConnection(db);
  return { projects: CONNECTION_PROJECTS, feedbacks: FEEDBACKS, dots: DOTS, today: "2026-10-27" };
}

// ─── 연결 상태 ───

/**
 * 다시 연결이 필요한 서비스 (노션 연결이 끊겼을 때). 알림·Profile 서비스 연결 화면에서 "다시 연결" 안내에 쓴다.
 * href로 보내면 노션 허용 화면을 거쳐 next로 돌아오고, 연결이 다시 정상이 된다. 시연(로그인 안 함)은 빈 목록.
 * 안내 문구·위치는 디자인 확인(#5) 후 화면 담당이 붙인다.
 */
export async function getReconnectAlerts(next = "/"): Promise<ReconnectAlert[]> {
  const db = await dbSession();
  return db ? readReconnectAlerts(db, next) : [];
}

/**
 * Profile > 서비스 연결 탭과 GNB 앱 아이콘(연결된 것만)이 같이 쓴다: 연결할 수 있는 서비스 전체와 내 연결 상태
 * (켜짐 = connections에 status 'on'). 끊긴 연결은 "연결 확인 필요" + 다시 연결 주소(끝나면 next로 돌아옴).
 * 시연(로그인 안 함)은 가짜 목록 그대로. 둘 다 모든 페이지의 GNB 안이라 page.tsx 대신
 * 서버 액션(src/lib/profile/actions.ts)이 이 함수를 부른다.
 */
export async function getServiceConnections(next = "/"): Promise<ProfileService[]> {
  const db = await dbSession();
  return db ? readServiceConnections(db, SERVICES, next) : SERVICES;
}


// ─── GNB: 알림·프로필 ───

/** GNB 알림 (스테디·프로젝트·시스템 탭). 로그인했으면 notifications 표, 아니면 시연 목록 */
export async function getNotifications(): Promise<NotiList> {
  const db = await dbSession();
  return db ? readNotifications(db) : NOTIS;
}

/** 프로필 메뉴·프로필 탭의 이름·이메일, 알림 설정 탭의 켜고 끈 값. 로그인했으면 profiles 표, 아니면 시연 프로필 */
export async function getProfile(): Promise<Profile> {
  const db = await dbSession();
  return db ? readProfile(db) : PROFILE;
}
