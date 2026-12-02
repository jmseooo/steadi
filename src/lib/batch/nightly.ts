import "server-only";

import type { AdminClient } from "@/lib/supabase/admin";
import { digestUser, type DigestResult } from "./digest";
import { connectUser } from "./connect";
import { syncNotion } from "./notion";

/*
 * 새벽 배치 전체: 진행 중 프로젝트가 있는 사용자마다 노션 다시 읽기(syncNotion) → AI 정리(digestUser) → 연결된 경험(connectUser).
 * 시간이 모자라면(deadline) 남은 사용자는 다음 날 — 안 읽은 기록은 그대로 남아 있어서 빠지지 않는다.
 * 결과는 숫자만 돌려준다 (실행 기록이 공개 레포 Actions 로그에 남으므로 이름·내용을 넣지 않는다).
 */

export type NightlySummary = {
  users: number;
  done: number; // 정리한 프로젝트
  empty: number; // 새 기록 없음
  busy: number; // Gemini 바쁨 → 내일
  error: number;
  skippedUsers: number; // 시간 초과로 내일
  cards: number;
  feedbacks: number;
  changes: number;
  records: number;
  assigned: number;
  notionPages: number; // 노션에서 새로 쓰거나 고친 페이지
  notionAuth: number; // 노션 연결이 끊긴 사용자 (다시 연결 필요)
  connected: number; // 새로 만든 연결된 경험
  errors: string[]; // 오류 메시지만 (사용자 id 앞 8자리)
};

export async function runNightly(db: AdminClient, opts: { deadline?: number; gapMs?: number } = {}): Promise<NightlySummary> {
  const { data, error } = await db.from("projects").select("user_id").eq("status", "진행 중").limit(10000);
  if (error) throw error;
  const users = [...new Set((data ?? []).map((r) => r.user_id as string))];

  const s: NightlySummary = { users: users.length, done: 0, empty: 0, busy: 0, error: 0, skippedUsers: 0, cards: 0, feedbacks: 0, changes: 0, records: 0, assigned: 0, notionPages: 0, notionAuth: 0, connected: 0, errors: [] };
  const add = (r: DigestResult, who: string) => {
    s[r.status] += 1;
    s.cards += r.cards ?? 0;
    s.feedbacks += r.feedbacks ?? 0;
    s.changes += r.changes ?? 0;
    if (r.status === "done") s.records += r.records ?? 0;
    if (r.error) s.errors.push(`${who}: ${r.error}`);
  };

  for (const [i, userId] of users.entries()) {
    if (opts.deadline && Date.now() > opts.deadline) {
      s.skippedUsers = users.length - i;
      break;
    }
    const who = userId.slice(0, 8);
    try {
      const n = await syncNotion(db, userId);
      s.notionPages += (n.saved ?? 0) + (n.updated ?? 0);
      if (n.status === "auth") s.notionAuth += 1;
      if (n.status === "error") s.errors.push(`${who} 노션: ${n.error}`);

      const out = await digestUser(db, userId, { gapMs: opts.gapMs });
      s.assigned += out.assigned;
      out.results.forEach((r) => add(r, who));

      const c = await connectUser(db, userId);
      s.connected += c.made;
      if (c.busy) s.busy += 1;
    } catch (e) {
      s.error += 1;
      s.errors.push(`${who}: ${(e as { message?: string })?.message ?? String(e)}`);
    }
  }
  return s;
}
