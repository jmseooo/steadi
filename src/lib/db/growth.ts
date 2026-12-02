import "server-only";
import type { GrowthCard } from "@/components/growth/growthCards";
import { MOMENTS, type Moment } from "@/components/growth/moments";
import type { Story, Suggestion } from "@/components/growth/stories";
import type { BriefingItem } from "@/components/home/data";
import type { ProjectTone } from "@/components/projectColors";
import { type ExperienceRow, toExperience } from "./projects";
import type { Db as DbSession } from "./session";
import { UUID } from "./format";

// 성장 화면(연결된 경험 바퀴·이야기·제안·성장의 순간)과 홈 브리핑: DB 줄 → 화면 타입

type ConnectedRow = {
  id: string;
  title: string;
  tone: ProjectTone;
  art: number;
  project_ids: string[];
  experience_ids: string[];
  evidence_count: number;
  category: string;
  story: {
    discovery: string;
    common: string[];
    pattern: Story["pattern"];
    save: string;
  };
  saved_as_moment: boolean;
  created_at: string;
};
const COLS =
  "id, title, tone, art, project_ids, experience_ids, evidence_count, category, story, saved_as_moment, created_at";

// 제안 카드 라벨·제목 그라데이션 끝색과 호버 빛 (시연 제안 카드 색, 보라는 같은 밝기로 맞춘 색)
const SUGGESTION_TONE: Record<ProjectTone, { accent: string; glow: string }> = {
  pink: { accent: "#cc0a67", glow: "#ffcbec" },
  orange: { accent: "#c53509", glow: "#ffd2a9" },
  blue: { accent: "#0365a1", glow: "#bae4fd" },
  purple: { accent: "#511abd", glow: "#dcd2ff" },
};

type Projects = Map<string, { name: string; tone: ProjectTone }>;

async function projectsOf({ supabase }: DbSession): Promise<Projects> {
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, color");
  if (error) throw error;
  return new Map(data.map((p) => [p.id, { name: p.name, tone: p.color }]));
}

const toCard = (r: ConnectedRow, projects: Projects): GrowthCard => ({
  art: r.art,
  tone: r.tone,
  tags: r.project_ids
    .map((id) => projects.get(id)?.name)
    .filter((n): n is string => !!n),
  title: r.title,
  // 화면은 아직 "N% 확신" — 다현이 "근거 기록 N개"로 바꾸는 중 (docs/team/dahyun.md)
  confidence: r.evidence_count,
  href: `/growth/connected/${r.id}`,
});

async function connectedRows(
  db: DbSession,
  limit?: number,
): Promise<ConnectedRow[]> {
  let q = db.supabase
    .from("connected_cards")
    .select(COLS)
    .order("created_at", { ascending: false });
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) throw error;
  return data as ConnectedRow[];
}

/** 성장 홈 연결된 경험 바퀴: 최신이 맨 앞(처음 가운데) */
export async function readGrowthCards(db: DbSession): Promise<GrowthCard[]> {
  const [rows, projects] = await Promise.all([
    connectedRows(db),
    projectsOf(db),
  ]);
  return rows.map((r) => toCard(r, projects));
}

async function toStory(
  db: DbSession,
  r: ConnectedRow,
  projects: Projects,
): Promise<Story> {
  const { data, error } = await db.supabase
    .from("experience_cards")
    .select("id, project_id, text, source, created_at")
    .in("id", r.experience_ids);
  if (error) throw error;
  const byId = new Map(
    (data as (ExperienceRow & { id: string })[]).map((e) => [e.id, e]),
  );
  const card = toCard(r, projects);
  return {
    id: r.id,
    title: r.title.replace(/\n/g, " "),
    discovery: r.story.discovery,
    // 뒤 → 앞 순서 그대로 (지워진 카드는 빼고)
    cards: r.experience_ids.flatMap((id) => {
      const e = byId.get(id);
      const p = e && projects.get(e.project_id);
      return e && p ? [{ card: toExperience(e, p.name), tone: p.tone }] : [];
    }),
    connected: {
      art: card.art,
      tone: card.tone,
      tags: card.tags,
      title: card.title,
      confidence: card.confidence,
    },
    common: r.story.common,
    pattern: r.story.pattern,
    save: r.story.save,
    saved: r.saved_as_moment,
  };
}

/** 연결된 경험 이야기 + 끝에 보여 줄 제안 카드 */
export async function readStory(
  db: DbSession,
  id: string,
): Promise<{ story: Story; suggestions: Suggestion[] } | undefined> {
  if (!UUID.test(id)) return undefined;
  const [{ data, error }, projects, sug] = await Promise.all([
    db.supabase.from("connected_cards").select(COLS).eq("id", id).maybeSingle(),
    projectsOf(db),
    db.supabase
      .from("suggestions")
      .select('project_id, stage, title, "desc", candidates, criteria, action')
      .eq("connected_id", id)
      .order("created_at"),
  ]);
  if (error) throw error;
  if (sug.error) throw sug.error;
  if (!data) return undefined;
  const story = await toStory(db, data as ConnectedRow, projects);
  const suggestions: Suggestion[] = sug.data.flatMap((s) => {
    const p = projects.get(s.project_id);
    if (!p) return [];
    return [
      {
        label: `${p.name} · ${s.stage}`,
        title: s.title,
        desc: s.desc,
        candidates: s.candidates,
        criteria: s.criteria,
        action: s.action,
        ...SUGGESTION_TONE[p.tone],
      },
    ];
  });
  return { story, suggestions };
}

/** 브리핑에서 부르는 이름: 한글 세 글자 이름은 성을 빼고("김다은" → "다은"), 없으면 빈 문자열 */
export async function readCallName({
  supabase,
  userId,
}: DbSession): Promise<string> {
  const { data } = await supabase
    .from("profiles")
    .select("name")
    .eq("user_id", userId)
    .maybeSingle();
  const name = (data?.name ?? "").trim();
  return /^[가-힣]{3}$/.test(name) ? name.slice(1) : name;
}

/** 홈 오늘의 브리핑: 아직 성장의 순간으로 저장하지 않은 최신 연결된 경험 3개 (앞 → 뒤) */
export async function readBriefings(db: DbSession): Promise<BriefingItem[]> {
  const [rows, projects] = await Promise.all([
    connectedRows(db, 10),
    projectsOf(db),
  ]);
  const fresh = rows.filter((r) => !r.saved_as_moment).slice(0, 3);
  return Promise.all(
    fresh.map(async (r) => ({
      card: toCard(r, projects),
      story: await toStory(db, r, projects),
      href: `/growth/connected/${r.id}`,
    })),
  );
}

/** 성장의 순간 카테고리 5개: 저장한 연결된 경험을 카테고리별로. cards는 그림 번호(개수 표시용) */
export async function readMoments(db: DbSession): Promise<Moment[]> {
  const { data, error } = await db.supabase
    .from("connected_cards")
    .select("art, category")
    .eq("saved_as_moment", true);
  if (error) throw error;
  return MOMENTS.map((m) => ({
    ...m,
    cards: data.filter((r) => r.category === m.slug).map((r) => r.art),
  }));
}

export async function readMoment(
  db: DbSession,
  slug: string,
): Promise<{ moment: Moment; cards: GrowthCard[] } | undefined> {
  const meta = MOMENTS.find((m) => m.slug === slug);
  if (!meta) return undefined;
  const [rows, projects] = await Promise.all([
    connectedRows(db),
    projectsOf(db),
  ]);
  const saved = rows.filter((r) => r.saved_as_moment && r.category === slug);
  return {
    moment: { ...meta, cards: saved.map((r) => r.art) },
    cards: saved.map((r) => toCard(r, projects)),
  };
}
