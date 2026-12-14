import "server-only";

import { digestProject } from "@/lib/ai/digest";
import { GeminiBusyError } from "@/lib/ai/gemini";
import { type ProjectStep, type RawRecord, type SourceApp } from "@/lib/model";
import type { AdminClient } from "@/lib/supabase/admin";

/*
 * 새벽 배치 1단계: 프로젝트마다 아직 안 읽은 기록 → AI 프로젝트 정리(digestProject) → DB 저장.
 *
 * 한 사용자 순서
 *   1) 프로젝트가 없는 새 기록을, 같은 대화방·페이지의 예전 기록이 속한 프로젝트로 넣는다
 *   2) 프로젝트마다 안 읽은 기록(analyzed_at 비어 있음)을 오래된 순으로 최대 MAX_RECORDS개
 *   3) Gemini 호출 → 경험 카드·피드백·변경 사항 넣기, 타임라인·인사이트 바꾸기, 히스토리 남기기
 *   4) 마지막에 기록을 "읽음"으로 표시. 중간에 실패하면 표시하지 않아 다음 배치가 다시 읽는다
 * Gemini가 바쁘면(GeminiBusyError) 그 프로젝트만 건너뛰고 다음 날 다시 한다.
 */

const MAX_RECORDS = 300; // 한 번에 보내는 기록 수 (나머지는 다음 배치)
const EXISTING_CARDS = 30; // 같은 카드를 또 만들지 않게 알려 주는 최근 카드 수
const GAP_MS = 4000; // Gemini 호출 사이 간격 (무료 등급 몰림 막기)

type Row = { id: string; source: SourceApp; source_title: string; url: string | null; author: string | null; text: string; at: string };
/** steps_edited_at: 사용자가 타임라인을 직접 고친 때 — 있으면 steps를 덮어쓰지 않는다 (006) */
export type ProjectRow = { id: string; name: string; goal: string; steps: ProjectStep[]; steps_edited_at: string | null };

export type DigestResult = {
  projectId: string;
  name: string;
  status: "done" | "empty" | "busy" | "error";
  records?: number;
  cards?: number;
  feedbacks?: number;
  changes?: number;
  problems?: string[];
  error?: string;
};

const toRecord = (r: Row): RawRecord => ({
  id: r.id,
  source: r.source,
  sourceTitle: r.source_title,
  url: r.url ?? undefined,
  author: r.author ?? undefined,
  text: r.text,
  at: r.at,
});

const check = <T extends { error: unknown }>(res: T) => {
  if (res.error) throw res.error;
  return res;
};

/** 1) 프로젝트 없는 기록을 같은 (앱, 대화방·페이지 이름)의 프로젝트로. 처음 보는 곳이면 그대로 둔다 (온보딩·새 프로젝트 찾기 몫) */
export async function assignBySource(db: AdminClient, userId: string) {
  const { data: loose } = check(
    await db.from("raw_records").select("id, source, source_title").eq("user_id", userId).is("project_id", null).limit(5000),
  );
  if (!loose?.length) return 0;

  const { data: known } = check(
    await db.from("raw_records").select("source, source_title, project_id").eq("user_id", userId).not("project_id", "is", null).limit(20000),
  );
  // (앱, 이름) → 가장 많이 속한 프로젝트
  const votes = new Map<string, Map<string, number>>();
  for (const r of known ?? []) {
    const k = `${r.source}\u0000${r.source_title}`;
    const m = votes.get(k) ?? new Map<string, number>();
    m.set(r.project_id, (m.get(r.project_id) ?? 0) + 1);
    votes.set(k, m);
  }
  const byProject = new Map<string, string[]>();
  for (const r of loose) {
    const m = votes.get(`${r.source}\u0000${r.source_title}`);
    if (!m) continue;
    const pid = [...m.entries()].sort((a, b) => b[1] - a[1])[0][0];
    byProject.set(pid, [...(byProject.get(pid) ?? []), r.id]);
  }
  let n = 0;
  for (const [pid, ids] of byProject) {
    for (let i = 0; i < ids.length; i += 500) {
      check(await db.from("raw_records").update({ project_id: pid }).in("id", ids.slice(i, i + 500)));
    }
    n += ids.length;
  }
  return n;
}

/** 원문 보기: 근거 중 사용자가 쓴 첫 기록 (없으면 첫 근거) */
function originOf(ids: string[], byId: Map<string, Row>, mine: (r: Row) => boolean) {
  const rows = ids.map((id) => byId.get(id)).filter((r): r is Row => !!r);
  const r = rows.find(mine) ?? rows[0];
  return { app: r.source, title: r.source_title, text: r.text, ...(r.url && { url: r.url }), recordIds: ids };
}

/** 히스토리 한 줄: "‘밴드 동아리’에서 새 기록 12개를 읽고 경험 카드 3장을 만들었어요." */
function historyText(rows: Row[], cards: number) {
  const titles = [...new Set(rows.map((r) => r.source_title))];
  const where = titles.length === 1 ? `‘${titles[0]}’에서` : `‘${titles[0]}’ 외 ${titles.length - 1}곳에서`;
  return cards > 0
    ? `${where} 새 기록 ${rows.length}개를 읽고 경험 카드 ${cards}장을 만들었어요.`
    : `${where} 새 기록 ${rows.length}개를 확인했어요.`;
}

const majority = (rows: Row[]) => {
  const c = new Map<SourceApp, number>();
  rows.forEach((r) => c.set(r.source, (c.get(r.source) ?? 0) + 1));
  return [...c.entries()].sort((a, b) => b[1] - a[1])[0][0];
};

/** 2)~4) 프로젝트 하나 */
export async function digestOneProject(db: AdminClient, userId: string, project: ProjectRow, me: string[]): Promise<DigestResult> {
  const base = { projectId: project.id, name: project.name };
  const { data: rows } = check(
    await db
      .from("raw_records")
      .select("id, source, source_title, url, author, text, at")
      .eq("user_id", userId)
      .eq("project_id", project.id)
      .is("analyzed_at", null)
      .order("at")
      .limit(MAX_RECORDS),
  );
  if (!rows?.length) return { ...base, status: "empty" };
  const records = rows as Row[];

  const { data: recent } = check(
    await db
      .from("experience_cards")
      .select("text")
      .eq("user_id", userId)
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .limit(EXISTING_CARDS),
  );

  let out;
  try {
    out = await digestProject({
      project: { name: project.name, goal: project.goal, steps: project.steps },
      records: records.map(toRecord),
      me,
      existingCards: (recent ?? []).map((c) => c.text),
    });
  } catch (e) {
    if (e instanceof GeminiBusyError) return { ...base, status: "busy", records: records.length };
    throw e;
  }
  const { digest, problems } = out;
  const byId = new Map(records.map((r) => [r.id, r]));
  const mine = (r: Row) => !r.author || me.includes(r.author);
  const now = new Date().toISOString();
  // 피드백 날짜 = 근거 기록 중 가장 이른 시각 (커넥션 달력에 그날로 찍힌다)
  const firstAt = (ids: string[]) => ids.map((id) => byId.get(id)?.at).filter(Boolean).sort()[0] ?? now;
  const own = { user_id: userId, project_id: project.id };

  if (digest.experiences.length) {
    check(
      await db.from("experience_cards").insert(
        digest.experiences.map((e) => ({
          ...own,
          text: e.text,
          source: e.source,
          at: now,
          summary: e.summary,
          steps: e.steps,
          origin: originOf(e.recordIds, byId, mine),
          record_ids: e.recordIds,
        })),
      ),
    );
  }
  if (digest.feedbacks.length) {
    check(
      await db.from("feedbacks").insert(
        digest.feedbacks.map((f) => ({
          ...own,
          type: f.type,
          source: f.source,
          line: f.line,
          at: firstAt(f.recordIds),
          title: f.title,
          meta: f.meta,
          original: f.original,
          summary: f.summary,
          suggestion: f.suggestion,
          record_ids: f.recordIds,
        })),
      ),
    );
  }
  if (digest.changes.length) {
    check(
      await db
        .from("changes")
        .insert(digest.changes.map((c) => ({ ...own, kind: c.kind, title: c.title, desc: c.desc, action: c.action, draft: c.draft ?? "", at: now }))),
    );
  }
  check(
    await db
      .from("projects")
      // 사용자가 직접 고친 타임라인은 그대로 둔다 (AI에게는 위에서 참고로만 보여 줌)
      .update({ ...(digest.steps.length && !project.steps_edited_at && { steps: digest.steps }), insight: digest.insight })
      .eq("id", project.id)
      .eq("user_id", userId),
  );
  check(
    await db.from("history").insert({ ...own, source: majority(records), text: historyText(records, digest.experiences.length), at: now }),
  );
  // 마지막에 읽음 표시 — 위에서 실패하면 여기까지 안 와서 다음 배치가 다시 읽는다
  const ids = records.map((r) => r.id);
  for (let i = 0; i < ids.length; i += 500) {
    check(await db.from("raw_records").update({ analyzed_at: now }).in("id", ids.slice(i, i + 500)));
  }

  return {
    ...base,
    status: "done",
    records: records.length,
    cards: digest.experiences.length,
    feedbacks: digest.feedbacks.length,
    changes: digest.changes.length,
    problems,
  };
}

/** 대화방 속 내 이름: 업로드할 때 대화방마다 고른 이름(consents.my_name) + 프로필 이름 */
export async function myNames(db: AdminClient, userId: string) {
  const [{ data: profile }, { data: consents }] = await Promise.all([
    db.from("profiles").select("name").eq("user_id", userId).maybeSingle(),
    db.from("consents").select("my_name").eq("user_id", userId).is("revoked_at", null).not("my_name", "is", null),
  ]);
  return [...new Set([profile?.name, ...(consents ?? []).map((c) => c.my_name)].filter((n): n is string => !!n))];
}

/** 사용자 한 명: 기록 배정 → 진행 중 프로젝트마다 정리 */
export async function digestUser(db: AdminClient, userId: string, opts: { gapMs?: number } = {}) {
  const gap = opts.gapMs ?? GAP_MS;
  const assigned = await assignBySource(db, userId);

  const [me, { data: projects }] = await Promise.all([
    myNames(db, userId),
    db.from("projects").select("id, name, goal, steps, steps_edited_at").eq("user_id", userId).eq("status", "진행 중").order("created_at"),
  ]);

  const results: DigestResult[] = [];
  let called = false;
  for (const p of (projects ?? []) as ProjectRow[]) {
    if (called && gap) await new Promise((r) => setTimeout(r, gap));
    try {
      const r = await digestOneProject(db, userId, p, me);
      called ||= r.status !== "empty";
      results.push(r);
    } catch (e) {
      called = true;
      results.push({ projectId: p.id, name: p.name, status: "error", error: (e as { message?: string })?.message ?? String(e) });
    }
  }
  return { userId, assigned, results };
}

