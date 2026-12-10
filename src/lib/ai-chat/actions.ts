"use server";

import { revalidatePath } from "next/cache";
import type { NewRawRecord } from "@/lib/model";
import { saveRawRecords, type SaveResult } from "@/lib/records";
import { getCurrentUser } from "@/lib/supabase/server";

/*
 * AI 대화 기록 저장 — 브라우저가 conversations.json을 파서(src/lib/parsers/ai-chat.ts)로 읽고, 사용자가 고른 대화의
 * 기록만 나눠서(요청 하나 1MB 안쪽 — src/lib/ai-chat/upload.ts) 이 함수로 보낸다. 로그인 사용자 권한(RLS)으로 저장.
 * 파일 전체를 서버로 보내지 않는 이유: ChatGPT 내보내기는 수십 MB라 서버 액션 본문 한도를 넘는다.
 * 브라우저에서 온 값이라 모양을 다시 확인한다 (source는 ai-chat만).
 */

const MAX_RECORDS = 2000; // 한 번에 받는 기록 수

export type AiChatSaved = ({ ok: true } & SaveResult) | { ok: false; error: "login" | "invalid" | "failed"; message: string };

export async function saveAiChatRecords(records: NewRawRecord[]): Promise<AiChatSaved> {
  if (!(await getCurrentUser())) return { ok: false, error: "login", message: "로그인이 필요해요" };
  if (!Array.isArray(records) || records.length > MAX_RECORDS || !records.every(isAiChatRecord)) {
    return { ok: false, error: "invalid", message: "AI 대화 기록 모양이 아니에요" };
  }
  try {
    // 필요한 칸만 다시 만들어 넘긴다 (다른 칸이 섞여 와도 저장되지 않게)
    const result = await saveRawRecords(
      records.map((r) => ({ source: "ai-chat", sourceTitle: r.sourceTitle, author: r.author, text: r.text, at: r.at, ...(r.seq ? { seq: r.seq } : {}) })),
    );
    revalidatePath("/", "layout");
    return { ok: true, ...result };
  } catch (e) {
    console.error("AI 대화 기록 저장 실패", e);
    return { ok: false, error: "failed", message: "AI 대화 기록을 저장하지 못했어요" };
  }
}

function isAiChatRecord(r: unknown): r is NewRawRecord {
  if (typeof r !== "object" || r === null) return false;
  const x = r as Record<string, unknown>;
  return (
    x.source === "ai-chat" &&
    typeof x.sourceTitle === "string" &&
    typeof x.text === "string" &&
    typeof x.at === "string" &&
    (x.author === undefined || typeof x.author === "string") &&
    (x.seq === undefined || (typeof x.seq === "number" && Number.isInteger(x.seq) && x.seq > 0))
  );
}
