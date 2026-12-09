"use client";

import { useState } from "react";
import { NOTI_TABS as TABS, type NotiList, type NotiTab } from "./notificationData";

// GNB 알림 드롭다운 (Figma "알림" 152:3198): 스테디 · 프로젝트 · 시스템 탭, 알림 줄은 호버 시 회색 배경
// 목록은 GNB가 데이터 함수(getNotifications)에서 받아 넘긴다. 받기 전에는 빈 목록
// 410×431 흰 패널. 알림 버튼 기준 왼쪽 -105 · 위 53 (Figma 프레임에서 버튼 1048,12 → 패널 943,65)
// 닫아도 패널은 남겨 둬서 고른 탭·읽음 표시가 유지된다
// 열 땐 알림 버튼 위치(왼쪽 123px)를 기준으로 0.97배에서 커지고, 닫을 땐 더 빨리 사라진다
export default function NotificationPanel({ open, notis }: { open: boolean; notis: NotiList | null }) {
  const [tab, setTab] = useState<NotiTab>("스테디");
  const [read, setRead] = useState<string[]>([]); // 누른 알림은 빨간 점을 지운다

  return (
    <div
      id="notifications"
      role="dialog"
      aria-label="알림"
      inert={!open}
      className={`absolute top-[53px] -left-[105px] z-40 h-[431px] w-[410px] max-md:right-[-68px] max-md:left-auto max-md:w-[min(410px,calc(100vw-32px))] flex-col gap-[10px] rounded-[36px] bg-white px-[22px] py-[24px] shadow-[0_4px_30px_rgba(0,0,0,0.06)] origin-[123px_0] max-md:origin-[calc(100%-86px)_0] transition-[opacity,translate,scale,display] transition-discrete ease-out ${
        open
          ? "flex duration-180 starting:-translate-y-[4px] starting:scale-97 starting:opacity-0"
          : "hidden -translate-y-[4px] scale-97 opacity-0 duration-120"
      }`}
    >
      <div className="flex flex-col gap-[8px] px-[4px]">
        <h2 className="px-[6px] text-[18px] leading-[27px] font-semibold">알림</h2>
        <div role="tablist" className="flex gap-[8px]">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={t === tab}
              onClick={() => setTab(t)}
              className={`h-[34px] rounded-[20px] px-[12px] text-[13px] leading-[16.9px] font-semibold transition-[background-color,color,scale] duration-200 ${
                t === tab ? "bg-ink text-white" : "border border-line bg-white text-ink-sub"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <ul className="noti-scroll -mr-[14px] flex-1 overflow-y-auto pr-[14px]">
        {(notis?.[tab] ?? []).map((n) => {
          const key = n.id;
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => setRead((r) => (r.includes(key) ? r : [...r, key]))}
                className="flex w-full flex-col rounded-[16px] px-[16px] py-[12px] text-left transition-colors duration-200 hover:scale-100 hover:bg-canvas"
              >
                <span className="flex w-full justify-between text-[11px] leading-[14.3px] text-disabled">
                  <span className="flex gap-[2px]">
                    {n.source.map((s, i) => (
                      <span key={i} className={i % 2 ? "font-medium" : ""}>
                        {s}
                      </span>
                    ))}
                  </span>
                  <span className="flex gap-[8px] font-medium">
                    {n.time}
                    <span
                      aria-label={n.unread && !read.includes(key) ? "읽지 않음" : undefined}
                      className={`size-[5px] rounded-full bg-[#ff4a65] ${n.unread && !read.includes(key) ? "" : "invisible"}`}
                    />
                  </span>
                </span>
                <span className="text-[14px] leading-[21px] font-semibold">{n.title}</span>
                <span className="text-[12px] leading-[16.8px] font-medium text-ink-sub">{n.desc}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
