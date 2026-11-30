import "server-only";

import type { ConnectionData, Feedback } from "@/components/connectionData";
import type { ProjectTone } from "@/components/projectColors";
import { SOURCE_NAME, type Feedback as FeedbackModel, type SourceApp } from "@/lib/model";
import { kstParts } from "./format";
import type { Db } from "./session";

/** 커넥션(내 피드백) 화면용 DB 조회. 프로젝트는 이름으로 구분한다 (필터 칩이 이름) */

type FeedbackRow = { id: string; project_id: string; type: string; source: string; line: string; at: string } & Pick<
  FeedbackModel,
  "title" | "meta" | "original" | "summary" | "suggestion"
>;

export async function readConnection({ supabase }: Db): Promise<ConnectionData> {
  const [projects, feedbacks] = await Promise.all([
    supabase.from("projects").select("id, name, color").order("created_at"),
    supabase
      .from("feedbacks")
      .select("id, project_id, type, source, line, at, title, meta, original, summary, suggestion")
      .order("at", { ascending: false })
      .limit(500),
  ]);
  if (projects.error) throw projects.error;
  if (feedbacks.error) throw feedbacks.error;

  const rows = projects.data as { id: string; name: string; color: ProjectTone }[];
  const byId = new Map(rows.map((p) => [p.id, p]));
  const list: Feedback[] = [];
  const dots: Record<string, ProjectTone[]> = {};

  for (const f of feedbacks.data as FeedbackRow[]) {
    const p = byId.get(f.project_id);
    if (!p) continue;
    const t = kstParts(f.at);
    list.push({
      id: f.id,
      type: f.type,
      source: SOURCE_NAME[f.source as SourceApp] ?? f.source,
      project: p.name,
      text: f.line,
      date: t.short,
      day: t.key,
      detail: {
        title: f.title,
        meta: `${t.md} ${t.hm} · ${f.meta}`, // Figma "10.27(화) 18:00 · 노션 ‘합주 피드백’"
        original: f.original,
        summary: f.summary,
        suggestion: f.suggestion,
      },
    });
    const day = (dots[t.key] ??= []);
    if (!day.includes(p.color)) day.push(p.color);
  }

  return {
    projects: Object.fromEntries(rows.map((p) => [p.name, p.color])),
    feedbacks: list,
    dots,
    today: kstParts(Date.now()).key,
  };
}
