"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveAiChatConversations } from "@/lib/ai-chat/upload";
import { AI_NAME, AiChatParseError, parseAiChatFile, type AiChatParsed } from "@/lib/parsers/ai-chat";
import { loadAiChatSample } from "./actions";

/*
 * AI 대화 파일 시험 (로컬 개발 전용)
 * 1) 가짜 시험 파일 또는 내 conversations.json 고르기 → 브라우저에서 파서로 읽기 (파일은 서버로 보내지 않음)
 * 2) 대화 목록에서 저장할 대화 고르기 (메시지 미리 보기) 3) 저장 → saveRawRecords 결과 (새로 저장 / 이미 있음)
 * 같은 파일을 다시 저장하면 전부 "이미 있음"이어야 한다 (중복 막기)
 */

const box = "rounded-[20px] border border-black/10 bg-white p-[20px]";
const btn = "rounded-full bg-[#292c2d] px-[18px] py-[10px] text-[14px] font-semibold text-white disabled:opacity-40";
const sub = "text-[13px] text-black/45";
const input = "rounded-[10px] border border-black/15 px-[12px] py-[8px] text-[14px]";
const day = (iso: string) => (iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function AiChatLab({ samples, user }: { samples: string[]; user: { id: string; name: string } | null }) {
  const [pending, start] = useTransition();
  const [log, setLog] = useState<string[]>([]);
  const [myName, setMyName] = useState("민서");
  const [source, setSource] = useState<{ name: string; text: string } | null>(null);
  const [parsed, setParsed] = useState<AiChatParsed | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);

  const say = (line: string) => setLog((l) => [...l, `${new Date().toLocaleTimeString("ko-KR")}  ${line}`]);

  // 내 이름이 바뀌면 다시 읽는다 (사용자 메시지의 author)
  const read = (src: { name: string; text: string }, name = myName) => {
    setSource(src);
    try {
      const r = parseAiChatFile(src.text, { myName: name });
      setParsed(r);
      setPicked(new Set(r.conversations.map((c) => c.id)));
      const messages = r.conversations.reduce((n, c) => n + c.records.length, 0);
      say(`${src.name}: ${AI_NAME[r.vendor]} 형식 · 대화 ${r.conversations.length}개 · 메시지 ${messages}개${r.skipped ? ` · 못 읽은 대화 ${r.skipped}개` : ""}`);
    } catch (e) {
      setParsed(null);
      say(`${src.name}: ${e instanceof AiChatParseError ? e.message : `읽기 오류 — ${(e as Error).message}`}`);
    }
  };

  const save = () =>
    start(async () => {
      if (!parsed) return;
      const chosen = parsed.conversations.filter((c) => picked.has(c.id));
      const r = await saveAiChatConversations(chosen, (done, total) => say(`저장 중 ${done}/${total}`));
      say(r.ok ? `저장 끝: 새로 ${r.saved}개 · 이미 있음 ${r.skipped}개 (요청 ${r.batches}번)` : `저장 실패: ${r.message} (앞에서 ${r.saved}개는 저장됨)`);
    });

  if (!user)
    return (
      <main className="mx-auto max-w-[760px] p-[24px]">
        <p className={box}>
          로그인이 필요해요 → <a className="underline" href="/api/dev/login?next=/dev/ai-chat">시험용 로그인</a>
        </p>
      </main>
    );

  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-[16px] p-[24px] text-[14px]">
      <header className="flex items-baseline justify-between">
        <h1 className="text-[20px] font-bold">AI 대화 파일 시험</h1>
        <p className={sub}>
          {user.name || "이름 없음"} ({user.id}) · <Link href="/dev/onboarding" className="underline">온보딩 시험</Link> ·{" "}
          <a href="/api/dev/login?logout=1" className="underline">로그아웃</a>
        </p>
      </header>

      <section className={box}>
        <h2 className="font-bold">1. 파일 고르기</h2>
        <p className={sub}>ChatGPT·Claude 내보내기 zip 안의 conversations.json. 브라우저에서만 읽고, 고른 대화의 메시지만 저장해요</p>
        <div className="mt-[10px] flex flex-wrap items-center gap-[8px]">
          <label className="flex items-center gap-[6px]">
            내 이름
            <input
              className={`${input} w-[100px]`}
              value={myName}
              onChange={(e) => setMyName(e.target.value)}
              onBlur={() => source && read(source)}
            />
          </label>
          {samples.map((name) => (
            <button
              key={name}
              className="rounded-full border border-black/15 px-[14px] py-[8px] disabled:opacity-40"
              disabled={pending}
              onClick={() => start(async () => read({ name, text: await loadAiChatSample(name) }))}
            >
              {name}
            </button>
          ))}
          <input
            type="file"
            accept=".json,application/json"
            disabled={pending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) start(async () => read({ name: file.name, text: await file.text() }));
              e.target.value = "";
            }}
          />
        </div>
      </section>

      {parsed && (
        <section className={box}>
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold">
              2. 대화 고르기 ({picked.size}/{parsed.conversations.length}) · {AI_NAME[parsed.vendor]}
            </h2>
            <span className="flex gap-[10px]">
              <button className="underline" onClick={() => setPicked(new Set(parsed.conversations.map((c) => c.id)))}>
                모두
              </button>
              <button className="underline" onClick={() => setPicked(new Set())}>
                없음
              </button>
            </span>
          </div>
          <ul className="mt-[10px] flex flex-col gap-[6px]">
            {parsed.conversations.map((c) => (
              <li key={c.id} className="rounded-[12px] border border-black/10 px-[12px] py-[8px]">
                <div className="flex items-center gap-[8px]">
                  <input
                    type="checkbox"
                    checked={picked.has(c.id)}
                    onChange={(e) =>
                      setPicked((s) => {
                        const next = new Set(s);
                        if (e.target.checked) next.add(c.id);
                        else next.delete(c.id);
                        return next;
                      })
                    }
                  />
                  <button className="flex-1 text-left font-medium" onClick={() => setOpen(open === c.id ? null : c.id)}>
                    {c.title}
                  </button>
                  <span className={sub}>
                    메시지 {c.records.length} · {day(c.from)} ~ {day(c.to)}
                  </span>
                </div>
                {open === c.id && (
                  <ol className="mt-[8px] flex flex-col gap-[6px] border-t border-black/10 pt-[8px]">
                    {c.records.map((r, i) => (
                      <li key={i} className="text-[13px]">
                        <span className="font-semibold">{r.author}</span> <span className={sub}>{day(r.at)}{r.seq ? ` · seq ${r.seq}` : ""}</span>
                        <p className="whitespace-pre-wrap">{r.text}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
          <button className={`${btn} mt-[12px]`} disabled={pending || !picked.size} onClick={save}>
            고른 대화 {picked.size}개 저장
          </button>
        </section>
      )}

      <section className={box}>
        <h2 className="font-bold">기록</h2>
        <pre className="mt-[8px] max-h-[240px] overflow-auto text-[12px] whitespace-pre-wrap">{log.join("\n") || "—"}</pre>
      </section>
    </main>
  );
}
