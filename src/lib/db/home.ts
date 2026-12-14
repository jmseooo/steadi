import "server-only";

import type { Change, HistoryItem, HomeProjects, Source } from "@/components/home/data";
import type { ProjectTone } from "@/components/projectColors";
import { clock } from "./format";
import type { Db } from "./session";

/*
 * 홈 화면용 DB 조회: 주요 변경 사항(닫지 않은 것) · 스테디 히스토리.
 * 오늘의 브리핑(연결된 경험 이야기)은 성장 화면을 DB에 연결할 때 같이 한다 — 그 전까지 DB 사용자에게는 안 보인다.
 */

// 히스토리 아이콘이 있는 앱만 (manual = 스테디가 한 일, 스테디 로고)
const HISTORY_SOURCES = new Set<string>(["kakao", "notion", "calendar", "drive", "ai-chat", "photo", "manual"]);

type ChangeRow = { id: string; project_id: string; kind: string; title: string; desc: string; action: string; draft: string };
type HistoryRow = { id: string; project_id: string | null; source: string; text: string; at: string };

export async function readHome({ supabase }: Db): Promise<{ projects: HomeProjects; changes: Change[]; history: HistoryItem[] }> {
  const [projects, changes, history] = await Promise.all([
    supabase.from("projects").select("id, name, color").order("created_at"),
    supabase
      .from("changes")
      .select('id, project_id, kind, title, "desc", action, draft')
      .eq("dismissed", false)
      .order("at", { ascending: false })
      .limit(30),
    supabase.from("history").select("id, project_id, source, text, at").order("at", { ascending: false }).limit(50),
  ]);
  if (projects.error) throw projects.error;
  if (changes.error) throw changes.error;
  if (history.error) throw history.error;

  return {
    projects: Object.fromEntries(
      (projects.data as { id: string; name: string; color: ProjectTone }[]).map((p) => [p.id, { name: p.name, tone: p.color }]),
    ),
    changes: (changes.data as ChangeRow[]).map((c) => ({
      id: c.id,
      project: c.project_id,
      kind: c.kind,
      title: c.title,
      desc: c.desc,
      action: c.action,
      draft: c.draft,
    })),
    history: (history.data as HistoryRow[])
      .filter((h) => HISTORY_SOURCES.has(h.source))
      .map((h) => ({ id: h.id, source: h.source as Source, project: h.project_id ?? undefined, text: h.text, time: clock(h.at) })),
  };
}
