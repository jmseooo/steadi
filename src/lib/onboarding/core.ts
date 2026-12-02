import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { groupProjects } from "@/lib/ai/group";
import type { RawRecord, SourceApp } from "@/lib/model";

/** 온보딩 프로젝트 묶기의 본체 (actions.ts groupMyRecords가 로그인 사용자 클라이언트로 부른다) */

export type Tone = "pink" | "orange" | "blue" | "purple";
export type OnboardingProject = { id: string; name: string; intro: string; goal: string; color: Tone; sources: { app: SourceApp; title: string }[]; records: number };

const TONES: Tone[] = ["pink", "orange", "blue", "purple"]; // 사용자마다 프로젝트 순서대로
const MAX_RECORDS = 600; // 묶기에 보내는 기록 (최근 것부터)

type Row = { id: string; source: SourceApp; source_title: string; url: string | null; author: string | null; text: string; at: string };

export class NoRecordsError extends Error {}

type Client = SupabaseClient;

export async function groupInto(supabase: Client, userId: string): Promise<{ projects: OnboardingProject[]; leftover: number }> {
  const { data: rows, error } = await supabase
    .from("raw_records")
    .select("id, source, source_title, url, author, text, at")
    .is("project_id", null)
    .order("at", { ascending: false })
    .limit(MAX_RECORDS);
  if (error) throw error;
  if (!rows.length) throw new NoRecordsError("가져온 기록이 아직 없어요");

  const records: RawRecord[] = (rows as Row[]).map((r) => ({
    id: r.id,
    source: r.source,
    sourceTitle: r.source_title,
    url: r.url ?? undefined,
    author: r.author ?? undefined,
    text: r.text,
    at: r.at,
  }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const grouping = await groupProjects([...records].reverse()); // AI에는 오래된 순으로

  const { count } = await supabase.from("projects").select("id", { count: "exact", head: true });
  const saved: OnboardingProject[] = [];
  for (const [i, p] of grouping.projects.entries()) {
    const evidence = p.recordIds.map((id) => byId.get(id)).filter((r): r is RawRecord => !!r);
    if (!evidence.length) continue;
    const sources = [...new Map(evidence.map((r) => [`${r.source}\u0000${r.sourceTitle}`, { app: r.source, title: r.sourceTitle }])).values()];
    const color = TONES[((count ?? 0) + i) % TONES.length];
    const startedAt = evidence.map((r) => r.at).sort()[0].slice(0, 10);

    const { data: proj, error: e1 } = await supabase
      .from("projects")
      .insert({ user_id: userId, name: p.name, intro: p.intro, goal: p.goal, color, sources, started_at: startedAt })
      .select("id")
      .single();
    if (e1) throw e1;

    // 근거 기록 + 같은 대화방·페이지의 나머지 기록도 이 프로젝트로 (AI는 일부만 근거로 고른다)
    const titles = sources.map((s) => s.title);
    const { error: e2 } = await supabase
      .from("raw_records")
      .update({ project_id: proj.id })
      .is("project_id", null)
      .in("source_title", titles);
    if (e2) throw e2;
    const { count: n } = await supabase.from("raw_records").select("id", { count: "exact", head: true }).eq("project_id", proj.id);

    saved.push({ id: proj.id, name: p.name, intro: p.intro, goal: p.goal, color, sources, records: n ?? evidence.length });
  }

  const { count: leftover } = await supabase.from("raw_records").select("id", { count: "exact", head: true }).is("project_id", null);
  return { projects: saved, leftover: leftover ?? 0 };
}
