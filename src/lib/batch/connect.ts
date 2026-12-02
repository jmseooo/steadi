import "server-only";

import { makeConnection } from "@/lib/ai/connect";
import { cosine, embedTexts, GeminiBusyError } from "@/lib/ai/gemini";
import type { ProjectStep } from "@/lib/model";
import type { AdminClient } from "@/lib/supabase/admin";

/*
 * 새벽 배치 2단계: 연결된 경험 만들기 (AI 정리 뒤에 돈다)
 *   1) 임베딩이 없는 경험 카드에 임베딩 넣기
 *   2) 최근 카드(씨앗)마다 다른 프로젝트에서 가장 비슷한 카드를 찾아 2~3장 묶음 후보
 *      — 임베딩만으로는 구분이 약해서(시험: 이야기 쌍 중앙 0.81, 아무 쌍 중앙 0.78) 상위 5%쯤(MIN_SIM)만 후보로 올리고
 *   3) AI가 "정말 같은 행동 방식인가"를 판단해 이야기·제안을 쓴다. 아니면 버린다
 *   4) connected_cards + suggestions 저장, 히스토리 한 줄
 */

const MIN_SIM = 0.83;
const SEED_DAYS = 3; // 최근 며칠 안에 만든 카드만 씨앗 (같은 후보를 매일 다시 묻지 않게)
const MAX_PER_RUN = 2; // 사용자 한 명당 하루에 새로 만드는 연결된 경험
const ART: Record<string, number[]> = {
  pink: [2, 4, 6, 14, 20, 22, 23, 24, 33],
  orange: [1, 8, 11, 13, 15, 17, 18, 19, 31, 32],
  blue: [3, 5, 7, 9, 10, 12, 25, 26, 27, 34],
  purple: [28, 29, 30],
};

type Card = { id: string; project_id: string; text: string; summary: string; steps: { label: string; text: string }[]; record_ids: string[]; created_at: string; vec: number[] };
type Project = { id: string; name: string; color: string; status: string; goal: string; steps: ProjectStep[] };

const parseVec = (v: unknown): number[] | null => (typeof v === "string" ? JSON.parse(v) : Array.isArray(v) ? (v as number[]) : null);

/** 1) 임베딩 없는 카드 채우기 */
export async function embedMissing(db: AdminClient, userId: string) {
  const { data, error } = await db.from("experience_cards").select("id, text, summary").eq("user_id", userId).is("embedding", null).limit(100);
  if (error) throw error;
  if (!data?.length) return 0;
  const vecs = await embedTexts(data.map((c) => `${c.text.replace(/\n/g, " ")} ${c.summary}`));
  for (const [i, c] of data.entries()) {
    const { error: e } = await db.from("experience_cards").update({ embedding: JSON.stringify(vecs[i]) }).eq("id", c.id);
    if (e) throw e;
  }
  return data.length;
}

/** 2) 묶음 후보: 씨앗 + 다른 프로젝트마다 가장 비슷한 카드 (MIN_SIM 이상) 최대 2장 */
export function findGroups(cards: Card[], used: Set<string>, since: string) {
  const groups: Card[][] = [];
  const taken = new Set(used);
  const seeds = cards.filter((c) => c.created_at >= since && !taken.has(c.id)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  for (const seed of seeds) {
    if (taken.has(seed.id)) continue;
    const bestByProject = new Map<string, { card: Card; sim: number }>();
    for (const c of cards) {
      if (c.project_id === seed.project_id || taken.has(c.id)) continue;
      const sim = cosine(seed.vec, c.vec);
      if (sim < MIN_SIM) continue;
      const cur = bestByProject.get(c.project_id);
      if (!cur || sim > cur.sim) bestByProject.set(c.project_id, { card: c, sim });
    }
    const others = [...bestByProject.values()].sort((a, b) => b.sim - a.sim).slice(0, 2).map((x) => x.card);
    if (!others.length) continue;
    const group = [...others.reverse(), seed]; // 화면 순서: 뒤 → 앞 (맨 앞이 씨앗)
    group.forEach((c) => taken.add(c.id));
    groups.push(group);
  }
  return groups;
}

export type ConnectResult = { embedded: number; candidates: number; made: number; busy?: boolean };

/** 사용자 한 명 */
export async function connectUser(db: AdminClient, userId: string): Promise<ConnectResult> {
  let embedded = 0;
  try {
    embedded = await embedMissing(db, userId);
  } catch (e) {
    if (e instanceof GeminiBusyError) return { embedded: 0, candidates: 0, made: 0, busy: true };
    throw e;
  }

  const [{ data: rows, error: e1 }, { data: projects, error: e2 }, { data: existing, error: e3 }] = await Promise.all([
    db.from("experience_cards").select("id, project_id, text, summary, steps, record_ids, created_at, embedding").eq("user_id", userId).eq("archived", false).not("embedding", "is", null).limit(2000),
    db.from("projects").select("id, name, color, status, goal, steps").eq("user_id", userId),
    db.from("connected_cards").select("experience_ids").eq("user_id", userId),
  ]);
  if (e1 || e2 || e3) throw e1 ?? e2 ?? e3;

  const cards: Card[] = (rows ?? []).map((r) => ({ ...r, vec: parseVec(r.embedding) ?? [] })).filter((c) => c.vec.length);
  const used = new Set((existing ?? []).flatMap((c) => c.experience_ids as string[]));
  const since = new Date(Date.now() - SEED_DAYS * 86_400_000).toISOString();
  const groups = findGroups(cards, used, since);
  const byId = new Map((projects ?? []).map((p) => [p.id, p as Project]));

  let made = 0;
  for (const group of groups) {
    if (made >= MAX_PER_RUN) break;
    const projectIds = [...new Set(group.map((c) => c.project_id))].reverse(); // 맨 앞 카드의 프로젝트가 첫 태그
    const inProgress = projectIds.map((id) => byId.get(id)).filter((p): p is Project => !!p && p.status === "진행 중");

    let out;
    try {
      out = await makeConnection({
        cards: group.map((c) => ({ project: byId.get(c.project_id)?.name ?? "", text: c.text, summary: c.summary, steps: c.steps })),
        projects: inProgress.map((p) => ({ name: p.name, goal: p.goal, stage: (p.steps.find((s) => s.state === "current")?.label ?? "").replace(/\n/g, " ") })),
      });
    } catch (e) {
      if (e instanceof GeminiBusyError) return { embedded, candidates: groups.length, made, busy: true };
      throw e;
    }
    const c = out.connection;
    if (!c) continue;

    const front = byId.get(group[group.length - 1].project_id)!;
    const tone = front.color in ART ? front.color : "blue";
    const { count } = await db.from("connected_cards").select("id", { count: "exact", head: true }).eq("user_id", userId);
    const art = ART[tone][(count ?? 0) % ART[tone].length];

    const { data: saved, error: e4 } = await db
      .from("connected_cards")
      .insert({
        user_id: userId,
        title: c.title,
        tone,
        art,
        project_ids: projectIds,
        experience_ids: group.map((g) => g.id),
        evidence_count: new Set(group.flatMap((g) => g.record_ids)).size,
        category: c.category,
        story: c.story,
      })
      .select("id")
      .single();
    if (e4) throw e4;

    const nameToId = new Map(inProgress.map((p) => [p.name, p.id]));
    const suggestions = c.suggestions
      .map((s) => ({ user_id: userId, connected_id: saved.id, project_id: nameToId.get(s.project)!, stage: s.stage, title: s.title, desc: s.desc, candidates: s.candidates, criteria: s.criteria, action: s.action }))
      .filter((s) => s.project_id);
    if (suggestions.length) {
      const { error: e5 } = await db.from("suggestions").insert(suggestions);
      if (e5) throw e5;
    }
    made += 1;
  }

  if (made) {
    await db.from("history").insert({ user_id: userId, source: "manual", text: `서로 다른 프로젝트에서 이어지는 경험 ${made}개를 찾았어요.` });
  }
  return { embedded, candidates: groups.length, made };
}
