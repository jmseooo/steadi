"use client";

import type { NewRawRecord } from "@/lib/model";
import type { AiChatConversation } from "@/lib/parsers/ai-chat";
import { saveAiChatRecords } from "./actions";

/*
 * 고른 AI 대화 저장 (브라우저에서 부른다). 서버 액션 본문은 1MB까지라 기록을 700KB 안쪽 묶음으로 나눠 차례로 보낸다.
 * 화면은 파일을 parseAiChatFile로 읽어 대화 목록을 보여 주고, 사용자가 고른 대화만 이 함수로 넘긴다:
 *   const r = await saveAiChatConversations(picked, (done, total) => 진행 표시);
 */

const MAX_BATCH_BYTES = 700 * 1024;
const MAX_BATCH_RECORDS = 1000; // 서버 액션이 한 번에 받는 2000개보다 적게

export type AiChatUploadResult =
  | { ok: true; saved: number; skipped: number; batches: number }
  | { ok: false; error: "login" | "invalid" | "failed"; message: string; saved: number };

export async function saveAiChatConversations(
  conversations: AiChatConversation[],
  onProgress?: (done: number, total: number) => void,
): Promise<AiChatUploadResult> {
  const batches = toBatches(conversations.flatMap((c) => c.records));
  let saved = 0;
  let skipped = 0;
  for (const [i, batch] of batches.entries()) {
    const r = await saveAiChatRecords(batch).catch(() => ({ ok: false as const, error: "failed" as const, message: "AI 대화 기록을 저장하지 못했어요" }));
    if (!r.ok) return { ...r, saved }; // 앞 묶음은 이미 저장됨 — 다시 올리면 중복은 건너뛴다
    saved += r.saved;
    skipped += r.skipped + r.updated;
    onProgress?.(i + 1, batches.length);
  }
  return { ok: true, saved, skipped, batches: batches.length };
}

const encoder = new TextEncoder();

function toBatches(records: NewRawRecord[]): NewRawRecord[][] {
  const batches: NewRawRecord[][] = [];
  let current: NewRawRecord[] = [];
  let bytes = 0;
  for (const r of records) {
    const size = encoder.encode(JSON.stringify(r)).length;
    if (current.length && (bytes + size > MAX_BATCH_BYTES || current.length >= MAX_BATCH_RECORDS)) {
      batches.push(current);
      current = [];
      bytes = 0;
    }
    current.push(r);
    bytes += size;
  }
  if (current.length) batches.push(current);
  return batches;
}
