import type { ConnectionData } from "@/components/connectionData";
import { DOTS, FEEDBACKS, PROJECTS as CONNECTION_PROJECTS } from "@/components/connectionData";
import { GROWTH_CARDS, type GrowthCard } from "@/components/growth/growthCards";
import { MOMENTS, momentCards, type Moment } from "@/components/growth/moments";
import { DEFAULT_STORY, STORIES, storySlugFor, SUGGESTIONS, type Story, type Suggestion } from "@/components/growth/stories";
import { BRIEFINGS, CHANGES, HISTORY, HOME_PROJECTS, type BriefingItem, type Change, type HistoryItem, type HomeProjects } from "@/components/home/data";
import type { ConnectedCardData } from "@/components/project-detail/Cards";
import { PROJECT_DETAILS, PROJECT_LIST, type ProjectDetailData, type ProjectListItem } from "@/components/project-detail/data";
import { readConnection } from "@/lib/db/connection";
import { readHome } from "@/lib/db/home";
import { listProjects, readProject } from "@/lib/db/projects";
import { dbSession } from "@/lib/db/session";

/*
 * 화면이 데이터를 받는 유일한 입구. 각 화면의 page.tsx가 여기 함수를 불러 화면 컴포넌트에 넘긴다.
 * 로그인했으면 DB(lib/db/)를 읽고, 아니면 components/ 아래 가짜 데이터(전시 시연)를 돌려준다.
 * 함수 속만 Supabase 조회로 바꾸고(DB 줄 → 화면 타입 변환은 lib/db/) 화면 코드는 건드리지 않는다.
 * DB로 옮긴 것: 프로젝트 목록·상세, 홈(변경 사항·히스토리. 브리핑은 성장과 같이), 커넥션(피드백). 나머지는 아직 가짜 데이터
 * 아직 여기로 안 옮긴 것: GNB의 알림·프로필, 온보딩, 경험 카드 자세히 보기 본문, 성장 그림 미리 받기(GrowthPreload)
 */

// 이야기가 있는 연결된 경험 카드에 자세히 보기 주소를 붙인다
const withStoryHref = <T extends ConnectedCardData>(card: T): T => {
  const slug = storySlugFor(card.title);
  return slug ? { ...card, href: `/growth/connected/${slug}` } : card;
};

// ─── 홈 ───

export type HomeData = {
  briefings: BriefingItem[];
  changes: Change[];
  history: HistoryItem[];
  projects: HomeProjects; // 변경 사항·히스토리의 project 열쇠 → 이름·색
};

export async function getHomeData(): Promise<HomeData> {
  const db = await dbSession();
  if (db) return { briefings: [], ...(await readHome(db)) };
  return { briefings: BRIEFINGS, changes: CHANGES, history: HISTORY, projects: HOME_PROJECTS };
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
  return { ...project, connected: project.connected.map(withStoryHref) };
}

// ─── 성장 ───

export async function getGrowthCards(): Promise<GrowthCard[]> {
  return GROWTH_CARDS.map(withStoryHref);
}

export async function getMoments(): Promise<Moment[]> {
  return MOMENTS;
}

export async function getMoment(slug: string): Promise<{ moment: Moment; cards: ConnectedCardData[] } | undefined> {
  const moment = MOMENTS.find((m) => m.slug === slug);
  return moment && { moment, cards: momentCards(moment) };
}

/** 연결된 경험 이야기 */
export async function getStory(slug: string): Promise<Story | undefined> {
  return STORIES[slug];
}

/** 이야기가 없는 카드가 여는 기본 이야기 (/growth/connected) */
export async function getDefaultStory(): Promise<Story> {
  return DEFAULT_STORY;
}

export async function getStorySlugs(): Promise<string[]> {
  return Object.keys(STORIES);
}

/** 이야기 끝에 보여 줄 제안 카드 */
export async function getSuggestions(): Promise<Suggestion[]> {
  return SUGGESTIONS;
}

// ─── 커넥션 ───

export async function getConnectionData(): Promise<ConnectionData> {
  const db = await dbSession();
  if (db) return readConnection(db);
  return { projects: CONNECTION_PROJECTS, feedbacks: FEEDBACKS, dots: DOTS, today: "2026-10-27" };
}
