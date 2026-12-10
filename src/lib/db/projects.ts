import "server-only";

import type { ConnectedCardData, ExperienceCardData } from "@/components/project-detail/Cards";
import { THEMES, type ProjectDetailData, type ProjectListItem } from "@/components/project-detail/data";
import type { ProjectTone } from "@/components/projectColors";
import { SOURCE_NAME, type ProjectStep, type SourceApp } from "@/lib/model";
import { ago, agoShort, dotDate, kstParts, UUID } from "./format";
import type { Db } from "./session";

/*
 * 프로젝트 화면용 DB 조회. DB 줄(snake_case) → 화면 타입으로 바꾼다.
 * RLS가 로그인한 사용자 줄만 돌려주므로 user_id 조건은 따로 걸지 않는다.
 */

type ProjectRow = {
  id: string;
  created_at: string;
  name: string;
  color: ProjectTone;
  status: "진행 중" | "종료";
  goal: string;
  started_at: string;
  steps: ProjectStep[];
  insight: { title: string; desc: string } | null;
};

export type ExperienceRow = {
  project_id: string;
  text: string;
  source: string;
  created_at: string;
  // 자세히 보기 본문 (readProject만 읽는다. 다른 곳은 비어 있어 detail 없이)
  at?: string;
  summary?: string;
  steps?: { label: string; text: string }[];
  origin?: { app?: SourceApp; title?: string; text?: string; url?: string };
};

// 자세히 보기 본문: "10.15(목) 14:00", 원문은 "노션 ‘페이지’ - 내용"
const toDetail = (row: ExperienceRow) => {
  const t = kstParts(row.at ?? row.created_at);
  const o = row.origin ?? {};
  return {
    date: `${t.md} ${t.hm}`,
    summary: row.summary ?? "",
    steps: row.steps ?? [],
    origin: {
      app: SOURCE_NAME[o.app ?? (row.source as SourceApp)] ?? "",
      text: [o.title && `‘${o.title}’`, o.text].filter(Boolean).join(" - "),
      ...(o.url && { url: o.url }),
    },
  };
};
type ConnectedRow = { id: string; title: string; tone: ProjectTone; art: number; project_ids: string[]; evidence_count: number; created_at: string };

const PROJECT_COLS = "id, created_at, name, color, status, goal, started_at, steps, insight";

export const toExperience = (row: ExperienceRow, tag: string): ExperienceCardData => ({
  tag,
  text: row.text,
  // 카드 아이콘은 지금 노션·카톡 두 가지뿐 — 다른 앱(AI 대화·캘린더 …) 아이콘이 생기면 넓힌다
  source: row.source === "notion" ? "notion" : "kakao",
  ...(row.summary && { detail: toDetail(row) }),
});

export async function listProjects({ supabase }: Db): Promise<ProjectListItem[]> {
  const [projects, cards] = await Promise.all([
    supabase.from("projects").select(PROJECT_COLS).order("created_at"),
    supabase.from("experience_cards").select("project_id, archived, created_at"),
  ]);
  if (projects.error) throw projects.error;
  if (cards.error) throw cards.error;

  // 저장 경험 수는 보관한 카드를 빼고, 마지막 감지 시각은 보관한 카드도 포함한다
  const counts = new Map<string, number>();
  const latest = new Map<string, string>();
  for (const c of cards.data) {
    if (!c.archived) counts.set(c.project_id, (counts.get(c.project_id) ?? 0) + 1);
    if (c.created_at > (latest.get(c.project_id) ?? "")) latest.set(c.project_id, c.created_at);
  }

  return (projects.data as ProjectRow[]).map((p) => ({
    title: p.name,
    color: p.color,
    experiences: counts.get(p.id) ?? 0,
    // 스테디가 마지막으로 감지한 때 = 가장 최근 경험 카드. 아직 없으면 온보딩에서 프로젝트를 찾은 때
    updated: agoShort(latest.get(p.id) ?? p.created_at),
    startedAt: dotDate(p.started_at),
    status: p.status,
    href: `/projects/${p.id}`,
  }));
}

export async function readProject({ supabase }: Db, id: string): Promise<ProjectDetailData | undefined> {
  if (!UUID.test(id)) return undefined; // 가짜 데이터 주소(/projects/marketing)로 들어온 경우

  const { data: p, error } = await supabase.from("projects").select(PROJECT_COLS).eq("id", id).maybeSingle<ProjectRow>();
  if (error) throw error;
  if (!p) return undefined;

  const [exp, con, all] = await Promise.all([
    supabase
      .from("experience_cards")
      .select("project_id, text, source, created_at, at, summary, steps, origin")
      .eq("project_id", id)
      .eq("archived", false)
      .order("created_at", { ascending: false }),
    supabase
      .from("connected_cards")
      .select("id, title, tone, art, project_ids, evidence_count, created_at")
      .contains("project_ids", [id])
      .order("created_at", { ascending: false }),
    supabase.from("projects").select("id, name"),
  ]);
  if (exp.error) throw exp.error;
  if (con.error) throw con.error;
  if (all.error) throw all.error;

  const names = new Map(all.data.map((r) => [r.id, r.name]));
  const experiences = (exp.data as ExperienceRow[]).map((r) => toExperience(r, p.name));
  const connected: ConnectedCardData[] = (con.data as ConnectedRow[]).map((r) => ({
    art: r.art,
    tone: r.tone,
    tags: r.project_ids.map((pid) => names.get(pid)).filter((n): n is string => !!n),
    title: r.title,
    evidenceCount: r.evidence_count,
    href: `/growth/connected/${r.id}`,
  }));

  return {
    id: p.id,
    name: p.name,
    color: p.color,
    theme: THEMES[p.color],
    status: p.status,
    goal: p.goal,
    startedAt: dotDate(p.started_at),
    steps: p.steps,
    insight: p.insight ?? { title: "", desc: "" },
    bundles: {
      // 묶음 미리보기는 최신 8장을 뒤 → 앞으로 겹친다
      connected: { count: connected.length, createdAgo: ago(con.data[0]?.created_at), cards: connected.slice(0, 8).reverse() },
      experience: { count: experiences.length, createdAgo: ago(exp.data[0]?.created_at), cards: experiences.slice(0, 8).reverse() },
    },
    connected,
    experiences,
  };
}
