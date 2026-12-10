"use client";

import Image from "next/image";
import { useState } from "react";
import EmptyState from "../EmptyState";
import FilterChips from "../FilterChips";
import { toneColors } from "../projectColors";
import { Chip } from "./Changes";
import { SOURCE_NAME, type HistoryItem, type HomeProjects, type Source } from "./data";

// 스테디 히스토리 (Figma 100:3093): 450×484 흰 패널 안 목록을 스크롤, 아래 50px은 흰색으로 흐려진다
// 칩: MVP 히스토리는 끝난 일만 남아 "진행중·완료"가 의미 없어서 프로젝트별로 (디자인 확인 #5).
// 주요 변경 사항처럼 개수를 붙이고, 항목이 있는 프로젝트만. 프로젝트 없는 일(서비스 연결 등)은 전체에만
export default function History({ history, projects }: { history: HistoryItem[]; projects: HomeProjects }) {
  const [filter, setFilter] = useState<string>("all");
  const count = (p: string) => history.filter((h) => h.project === p).length;
  const keys = ["all", ...Object.keys(projects).filter((p) => count(p) > 0)];
  const labels = [`전체 ${history.length}`, ...keys.slice(1).map((p) => `${projects[p].name} ${count(p)}`)];
  const current = keys.includes(filter) ? filter : "all";
  const items = history.filter((h) => current === "all" || h.project === current);

  return (
    <section className="flex w-full shrink-0 flex-col gap-[18px] lg:w-[450px]">
      <div className="flex flex-col gap-[12px] px-[10px]">
        <h2 className="flex items-center gap-[8px] text-[18px] leading-[25.2px] font-bold">
          스테디 히스토리
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <circle cx="8" cy="8" r="7.4" stroke="#8E8F93" strokeWidth="1.2" />
            <path d="M8 7.2V11.7" stroke="#8E8F93" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="8" cy="4.9" r="0.85" fill="#8E8F93" />
          </svg>
        </h2>
        {/* 히스토리가 하나도 없으면 "전체 0" 칩만 남아 어색해서 숨긴다 */}
        {history.length > 0 && (
          <FilterChips
            items={labels}
            value={labels[keys.indexOf(current)]}
            onChange={(label) => setFilter(keys[labels.indexOf(label)])}
            height={34}
          />
        )}
      </div>

      {/* 히스토리가 하나도 없으면 상자를 정사각형(lg 폭 450 = 높이 450)으로 줄이고, 빈 문구는 상자 가운데(위 203px) */}
      <div className={`relative overflow-hidden rounded-[28px] bg-white ${history.length === 0 ? "h-[450px]" : "h-[484px]"}`}>
        {items.length === 0 && (
          <EmptyState
            className={`absolute inset-x-0 px-[25px] ${history.length === 0 ? "top-[203px]" : "top-[200px]"}`}
            title="아직 스테디가 한 일이 없어요"
            desc="서비스를 연결하면 기록을 가져와 정리한 일이 여기에 쌓여요"
          />
        )}
        <ul className="flex h-full flex-col gap-[20px] overflow-y-auto px-[25px] pt-[22px] pb-[50px] [scrollbar-width:none]">
          {items.map((h) => {
            const project = h.project ? projects[h.project] : undefined;
            const color = project ? toneColors(project.tone) : { tagBg: "var(--color-canvas)", tagText: "var(--color-ink-muted)" };
            return (
              <li key={h.id ?? h.text} className="flex items-center gap-[16px]">
                <SourceIcon source={h.source} />
                <div className="flex min-w-0 flex-col gap-[5px]">
                  <div className="flex gap-[8px]">
                    {h.time ? (
                      <Chip className="rounded-[7px] bg-canvas font-bold text-ink-muted">
                        <span>완료</span>
                        <span>·</span>
                        <span>{h.time}</span>
                      </Chip>
                    ) : (
                      <Chip className="bg-disabled text-white">진행 중</Chip>
                    )}
                    <Chip style={{ background: color.tagBg, color: color.tagText }}>
                      <span>{SOURCE_NAME[h.source]}</span>
                      {project && (
                        <>
                          <span>·</span>
                          <span>{project.name}</span>
                        </>
                      )}
                    </Chip>
                  </div>
                  <p className="text-[14px] leading-[18.9px] font-semibold text-ink-sub">{h.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[50px] bg-linear-to-b from-white/0 to-white" />
      </div>
    </section>
  );
}

// 출처 아이콘 22px. 노션은 그림자 여백(왼쪽 10·위 8) 포함 42px, 드라이브는 GNB 앱 아이콘(32px 타일 이미지)을 22에 맞춰 축소
// 출처 아이콘 22px. 사진은 GNB 앱 아이콘(흰 타일·그림자 여백 포함)을 드라이브처럼 잘라 보이고,
// AI 대화는 이미지가 없어 말풍선을 그린다. 스테디가 한 일(manual)은 스테디 로고
function SourceIcon({ source }: { source: Source }) {
  return (
    <span className="relative size-[22px] shrink-0">
      {source === "ai-chat" ? (
        <span role="img" aria-label="AI 대화" className="flex size-[22px] items-center justify-center rounded-[6px] bg-[linear-gradient(135deg,#7b6cff,#3fa9f5)]">
          <svg width="13" height="12" viewBox="0 0 13 12" fill="none" aria-hidden>
            <path
              d="M2.5 1h8A1.5 1.5 0 0 1 12 2.5v4.6a1.5 1.5 0 0 1-1.5 1.5H6.2L3.4 10.8V8.6h-.9A1.5 1.5 0 0 1 1 7.1V2.5A1.5 1.5 0 0 1 2.5 1Z"
              fill="white"
            />
            <path d="M6.5 2.9 7 4.3l1.4.5L7 5.3l-.5 1.4L6 5.3l-1.4-.5L6 4.3l.5-1.4Z" fill="#5b8cff" />
          </svg>
        </span>
      ) : source === "manual" ? (
        <span className="flex size-[22px] items-center justify-center rounded-[6px] bg-canvas">
          <Image src="/assets/logo-mark.png" alt="스테디" width={27} height={22} className="h-[12px] w-[14.9px]" />
        </span>
      ) : source === "photo" ? (
        <Image src="/assets/app-photos.png" alt="사진" width={29} height={29} className="absolute -top-[3.67px] -left-[7.33px] size-[29.33px] max-w-none" />
      ) : source === "notion" ? (
        <Image src="/assets/home/hist-notion.png" alt="노션" width={42} height={42} className="absolute -top-[8px] -left-[10px] size-[42px] max-w-none" />
      ) : source === "drive" ? (
        <Image src="/assets/app-drive.png" alt="Google Drive" width={29} height={29} className="absolute -top-[3.67px] -left-[7.33px] size-[29.33px] max-w-none" />
      ) : (
        <Image src={`/assets/home/hist-${source}.png`} alt={source === "kakao" ? "카카오톡" : "캘린더"} width={22} height={22} className="size-[22px] rounded-[6px]" />
      )}
    </span>
  );
}
