import type { NewRawRecord } from "@/lib/model";

/*
 * AI 대화 파일 파서 — ChatGPT·Claude 설정의 "데이터 내보내기"(zip) 안 conversations.json을 읽어
 * 메시지 1개 = 원본 기록 1줄(NewRawRecord, source = 'ai-chat')로 바꾼다. 저장은 saveRawRecords (src/lib/records.ts).
 * 서버·브라우저 어디서나 돈다 (파일이 커서 브라우저에서 먼저 읽고, 고른 대화만 나눠 보낸다 — /dev/ai-chat).
 *
 * ⚠️ 실제 내보내기 파일 없이 공개된 형식 기준으로 만들었다 (PR #18). 파일이 오면 구조를 비교해 확인한다.
 *
 * ChatGPT (conversations.json = 대화 배열)
 *   { title, create_time(초), mapping: { [노드 id]: { message, parent, children } }, current_node }
 *   message = { id, author: { role: user·assistant·system·tool }, create_time(초), content: { content_type, parts[] }, metadata }
 *   → 대화가 가지처럼 갈라져 있다 (답 다시 받기·질문 고치기). 마지막으로 본 가지(current_node → parent …)만 읽는다
 * Claude (conversations.json = 대화 배열)
 *   { uuid, name, created_at(ISO), chat_messages: [{ uuid, sender: human·assistant, text, content[{ type, text }], created_at, attachments }] }
 *
 * 읽는 것: 사용자·AI가 화면에 쓴 글만 (text·multimodal_text, content의 text 블록)
 * 빼는 것: 시스템·도구 메시지, 숨긴 메시지(맞춤 설정), 생각 과정, 코드 실행 결과·검색 결과, 첨부 파일 내용(다른 사람 문서일 수 있다), 이미지
 */

export type AiChatVendor = "chatgpt" | "claude";

/** 대화 하나 = 원본 기록 묶음 하나 (raw_records.source_title = 대화 제목) */
export type AiChatConversation = {
  id: string; // 서비스의 대화 id (화면에서 고르기용, 저장하지 않음)
  title: string;
  from: string; // 첫 메시지 시각 (ISO)
  to: string; // 마지막 메시지 시각 (ISO)
  records: NewRawRecord[];
};

export type AiChatParsed = { vendor: AiChatVendor; conversations: AiChatConversation[]; skipped: number };

export class AiChatParseError extends Error {}

export const AI_NAME: Record<AiChatVendor, string> = { chatgpt: "ChatGPT", claude: "Claude" };
const UNTITLED = "제목 없는 대화";
const MAX_TEXT = 20_000; // 메시지 한 개 글자 수 상한 = 저장 함수와 같음 (긴 코드 답변이 요청 한도를 넘지 않게 미리 자른다)
const clip = (text: string) => (text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) : text);

type Opts = {
  /** 사용자 메시지의 author. 새벽 정리가 이 이름(프로필 이름·consents.my_name)을 "사용자"로 본다 */
  myName: string;
};

/** 파일 글을 읽어 파싱. JSON이 아니거나 두 형식 모두 아니면 AiChatParseError */
export function parseAiChatFile(text: string, opts: Opts): AiChatParsed {
  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    throw new AiChatParseError("JSON 파일이 아니에요. 내보내기 zip을 풀어 conversations.json을 골라 주세요");
  }
  return parseAiChatExport(json, opts);
}

export function parseAiChatExport(json: unknown, opts: Opts): AiChatParsed {
  const list = Array.isArray(json) ? json : isObj(json) && Array.isArray(json.conversations) ? json.conversations : null;
  if (!list) throw new AiChatParseError("대화 목록을 찾지 못했어요. ChatGPT·Claude의 conversations.json인지 확인해 주세요");
  const first = list.find(isObj);
  if (!first) return { vendor: "chatgpt", conversations: [], skipped: 0 };

  const vendor: AiChatVendor | null = "mapping" in first ? "chatgpt" : "chat_messages" in first ? "claude" : null;
  if (!vendor) throw new AiChatParseError("ChatGPT·Claude 내보내기 형식이 아니에요");
  const myName = opts.myName.trim() || "나";

  let skipped = 0;
  const conversations: AiChatConversation[] = [];
  for (const c of list) {
    const conv = isObj(c) ? (vendor === "chatgpt" ? readChatGpt(c, myName) : readClaude(c, myName)) : null;
    if (!conv) {
      skipped += 1;
      continue;
    }
    if (conv.records.length) conversations.push(withSeq(conv));
  }
  // 최근 대화가 위로
  conversations.sort((a, b) => b.to.localeCompare(a.to));
  return { vendor, conversations, skipped };
}

// ─── ChatGPT ───────────────────────────────────────────

const GPT_TEXT_TYPES = new Set(["text", "multimodal_text"]);

function readChatGpt(c: Obj, myName: string): AiChatConversation | null {
  const mapping = isObj(c.mapping) ? c.mapping : null;
  if (!mapping) return null;
  const title = str(c.title) || UNTITLED;
  const convTime = time(c.create_time);

  // 마지막으로 본 가지: current_node에서 parent를 따라 처음까지 → 뒤집기. current_node가 없으면 가장 늦은 끝 노드
  let nodeId = str(c.current_node) || latestLeaf(mapping);
  const path: Obj[] = [];
  const seen = new Set<string>();
  while (nodeId && !seen.has(nodeId)) {
    seen.add(nodeId);
    const node = mapping[nodeId];
    if (!isObj(node)) break;
    if (isObj(node.message)) path.push(node.message);
    nodeId = str(node.parent);
  }
  path.reverse();

  const records: NewRawRecord[] = [];
  for (const m of path) {
    const role = isObj(m.author) ? str(m.author.role) : "";
    if (role !== "user" && role !== "assistant") continue;
    const meta = isObj(m.metadata) ? m.metadata : {};
    if (meta.is_visually_hidden_from_conversation) continue;
    const content = isObj(m.content) ? m.content : null;
    if (!content || !GPT_TEXT_TYPES.has(str(content.content_type))) continue;
    // parts: 글은 문자열, 이미지·파일은 객체 → 글만
    const text = (Array.isArray(content.parts) ? content.parts : []).filter((p): p is string => typeof p === "string").join("\n").trim();
    if (!text) continue;
    records.push({
      source: "ai-chat",
      sourceTitle: title,
      author: role === "user" ? myName : AI_NAME.chatgpt,
      text: clip(text),
      at: time(m.create_time) ?? convTime ?? new Date(0).toISOString(),
    });
  }
  return conversation(str(c.conversation_id) || str(c.id) || title, title, records);
}

function latestLeaf(mapping: Obj): string {
  let best = "";
  let bestTime = -Infinity;
  for (const [id, node] of Object.entries(mapping)) {
    if (!isObj(node) || (Array.isArray(node.children) && node.children.length)) continue;
    const t = isObj(node.message) && typeof node.message.create_time === "number" ? node.message.create_time : 0;
    if (t >= bestTime) [best, bestTime] = [id, t];
  }
  return best;
}

// ─── Claude ────────────────────────────────────────────

function readClaude(c: Obj, myName: string): AiChatConversation | null {
  if (!Array.isArray(c.chat_messages)) return null;
  const title = str(c.name) || UNTITLED;
  const convTime = time(c.created_at);

  const records: NewRawRecord[] = [];
  for (const m of c.chat_messages) {
    if (!isObj(m)) continue;
    const sender = str(m.sender);
    if (sender !== "human" && sender !== "assistant") continue;
    // content 블록이 있으면 그중 글(text)만 — 생각 과정(thinking)·도구 사용·도구 결과는 뺀다. 없으면 예전 형식의 text
    const blocks = Array.isArray(m.content) ? m.content.filter(isObj) : [];
    const text = (blocks.length ? blocks.filter((b) => b.type === "text").map((b) => str(b.text)).join("\n") : str(m.text)).trim();
    if (!text) continue;
    records.push({
      source: "ai-chat",
      sourceTitle: title,
      author: sender === "human" ? myName : AI_NAME.claude,
      text: clip(text),
      at: time(m.created_at) ?? convTime ?? new Date(0).toISOString(),
    });
  }
  return conversation(str(c.uuid) || title, title, records);
}

// ─── 공통 ──────────────────────────────────────────────

function conversation(id: string, title: string, records: NewRawRecord[]): AiChatConversation {
  const times = records.map((r) => r.at).sort();
  return { id, title, from: times[0] ?? "", to: times[times.length - 1] ?? "", records };
}

/**
 * 같은 대화 안에서 시각·사람·글이 똑같은 메시지("고마워" 두 번 등)는 seq로 구분한다 (카톡 파서와 같은 규칙).
 * 같은 파일을 다시 올리면 같은 순번이 나와 저장 함수가 중복으로 건너뛴다
 */
function withSeq(conv: AiChatConversation): AiChatConversation {
  const count = new Map<string, number>();
  const records = conv.records.map((r) => {
    const key = [r.at, r.author, r.text].join("\u0000");
    const n = count.get(key) ?? 0;
    count.set(key, n + 1);
    return n ? { ...r, seq: n } : r;
  });
  return { ...conv, records };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** ChatGPT는 초(소수점), Claude는 ISO 문자열 → ISO. 못 읽으면 undefined */
function time(v: unknown): string | undefined {
  const d = typeof v === "number" ? new Date(v * 1000) : typeof v === "string" && v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : undefined;
}
