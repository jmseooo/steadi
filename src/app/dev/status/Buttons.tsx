"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { fillSample, runNightlyNow } from "./actions";

const btn = "rounded-full px-[16px] py-[9px] text-[13.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-35";
const dark = `${btn} bg-[#1f2124] text-white`;
const light = `${btn} border border-black/12 bg-white text-[#1f2124]`;

export default function Buttons({ loggedIn, canAi }: { loggedIn: boolean; canAi: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [log, setLog] = useState<{ label: string; ok: boolean; lines: string[] } | null>(null);

  const run = (label: string, fn: () => Promise<{ ok: boolean; lines: string[] }>) =>
    start(async () => {
      setLog({ label, ok: true, lines: ["하는 중… (AI를 부르면 30초~1분)"] });
      const out = await fn().catch((e: Error) => ({ ok: false, lines: [e.message] }));
      setLog({ label, ...out });
      router.refresh(); // 위 "내 계정" 칸을 다시 센다
    });
  const aiWhy = !loggedIn ? "먼저 로그인해요" : !canAi ? "Gemini 키와 secret 키가 있어야 해요" : undefined;

  return (
    <div className="mt-[12px] flex flex-col gap-[12px]">
      <div className="flex flex-wrap gap-[8px]">
        {!loggedIn && (
          <a className={dark} href="/api/dev/login?next=/dev/status">
            시험 계정으로 로그인
          </a>
        )}
        <button type="button" className={loggedIn ? dark : light} disabled={pending || !!aiWhy} title={aiWhy} onClick={() => run("시험 데이터 채우기", fillSample)}>
          시험 데이터 채우기
        </button>
        <button type="button" className={light} disabled={pending || !!aiWhy} title={aiWhy} onClick={() => run("지금 새벽 정리", runNightlyNow)}>
          지금 새벽 정리
        </button>
        <a className={light} href="/api/dev/login?logout=1&next=/dev/status">
          새 시험 계정으로 바꾸기
        </a>
      </div>
      <ul className="flex flex-col gap-[3px] text-[12.5px] leading-[18px] text-[#6b6f76]">
        <li><b>시험 데이터 채우기</b> 가짜 밴드 대화 → AI 묶기 → 첫 정리. 홈·프로젝트·변경 카드(초안)가 채워져요</li>
        <li><b>지금 새벽 정리</b> 새벽 3시를 기다리지 않고 내 계정만 정리해요</li>
        <li><b>새 시험 계정</b> 빈 계정으로 처음부터 (구글로 로그인한 상태면 로그아웃돼요)</li>
        {aiWhy && <li className="text-[#c2410c]">AI 버튼이 꺼진 이유: {aiWhy}</li>}
      </ul>
      {log && (
        <div className={`rounded-[12px] px-[12px] py-[10px] text-[12.5px] leading-[19px] ${log.ok ? "bg-[#f6f7f8]" : "bg-[#fdecec] text-[#b42318]"}`}>
          <b>{log.label}</b>
          {log.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      )}
    </div>
  );
}
