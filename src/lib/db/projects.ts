import "server-only";

import type { ConnectedCardData, ExperienceCardData } from "@/components/project-detail/Cards";
import { THEMES, type ProjectDetailData, type ProjectListItem } from "@/components/project-detail/data";
import type { ProjectTone } from "@/components/projectColors";
import type { ProjectStep } from "@/lib/model";
import { ago, dotDate, UUID } from "./format";
import type { Db } from "./session";

/*
 * 프로젝트 화면용 DB 조회. DB 줄(snake_case) → 화면 타입으로 바꾼다.
 * RLS가 로그인한 사용자 줄만 돌려주므로 user_id 조건은 따로 걸지 않는다.
 */

type ProjectRow = {
  id: string;
  name: string;
  color: ProjectTone;
  status: "진행 중" | "종료";
  goal: string;
  started_at: string;
  steps: ProjectStep[];
  insight: { title: string; desc: string } | null;
};

type ExperienceRow = { project_id: string; text: string; source: string; created_at: string };
type ConnectedRow = { title: string; tone: ProjectTone; art: number; project_ids: string[]; evidence_count: number; created_at: string };

const PROJECT_COLS = "id, name, color, status, goal, started_at, steps, insight";

const toExperience = (row: ExperienceRow, tag: string): ExperienceCardData => ({
  tag,
  text: row.text,
  // 카드 아이콘은 지금 노션·카톡 두 가지뿐 — 다른 앱(AI 대화·캘린더 …) 아이콘이 생기면 넓힌다
  source: row.source === "notion" ? "notion" : "kakao",
});

export async function listProjects({ supabase }: Db): Promise<ProjectListItem[]> {
  const [projects, cards] = await Promise.all([
    supabase.from("projects").select(PROJECT_COLS).order("created_at"),
    supabase.from("experience_cards").select("project_id").eq("archived", false),
  ]);
  if (projects.error) throw projects.error;
  if (cards.error) throw cards.error;

  const counts = new Map<string, number>();
  for (const c of cards.data) counts.set(c.project_id, (counts.get(c.project_id) ?? 0) + 1);

  return (projects.data as ProjectRow[]).map((p) => ({
    title: p.name,
    color: p.color,
    experiences: counts.get(p.id) ?? 0,
    hours: 0, // TODO: "N시간"이 무엇을 셀지 정해지면 채운다 (백로그)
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
      .select("project_id, text, source, created_at")
      .eq("project_id", id)
      .eq("archived", false)
      .order("created_at", { ascending: false }),
    supabase
      .from("connected_cards")
      .select("title, tone, art, project_ids, evidence_count, created_at")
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
    // 화면은 아직 "N% 확신" — 다현이 "근거 기록 N개"로 바꾸는 중 (docs/team/dahyun.md)
    confidence: r.evidence_count,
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
