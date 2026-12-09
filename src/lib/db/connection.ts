import "server-only";

import type { ConnectionData, Feedback } from "@/components/connectionData";
import type { ProjectTone } from "@/components/projectColors";
import { SOURCE_NAME, type Feedback as FeedbackModel, type SourceApp } from "@/lib/model";
import { kstParts } from "./format";
import type { Db } from "./session";

/** 커넥션(내 피드백) 화면용 DB 조회. 프로젝트는 이름으로 구분한다 (필터 칩이 이름) */

type FeedbackRow = { id: string; project_id: string; type: string; source: string; line: string; at: string; record_ids: string[] } & Pick<
  FeedbackModel,
  "title" | "meta" | "original" | "summary" | "suggestion"
>;

export async function readConnection({ supabase }: Db): Promise<ConnectionData> {
  const [projects, feedbacks] = await Promise.all([
    supabase.from("projects").select("id, name, color").order("created_at"),
    supabase
      .from("feedbacks")
      .select("id, project_id, type, source, line, at, title, meta, original, summary, suggestion, record_ids")
      .order("at", { ascending: false })
      .limit(500),
  ]);
  if (projects.error) throw projects.error;
  if (feedbacks.error) throw feedbacks.error;

  // "노션에서 열기": 피드백 근거 기록 중 원본 주소가 있는 첫 기록 (카톡은 주소가 없어 링크를 숨긴다)
  const fbRows = feedbacks.data as FeedbackRow[];
  const recordIds = [...new Set(fbRows.flatMap((f) => f.record_ids ?? []))];
  const urls = new Map<string, { href: string; app: SourceApp }>();
  for (let i = 0; i < recordIds.length; i += 200) {
    const { data, error } = await supabase.from("raw_records").select("id, source, url").in("id", recordIds.slice(i, i + 200)).not("url", "is", null);
    if (error) throw error;
    for (const r of data as { id: string; source: SourceApp; url: string }[]) if (/^https?:\/\//.test(r.url)) urls.set(r.id, { href: r.url, app: r.source });
  }

  const rows = projects.data as { id: string; name: string; color: ProjectTone }[];
  const byId = new Map(rows.map((p) => [p.id, p]));
  const list: Feedback[] = [];
  const dots: Record<string, ProjectTone[]> = {};

  for (const f of fbRows) {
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
        link: (f.record_ids ?? []).map((id) => urls.get(id)).find(Boolean),
        origin: { app: f.source as SourceApp, label: f.meta }, // 링크가 없을 때(카톡 등) 누를 수 없는 출처 글자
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
