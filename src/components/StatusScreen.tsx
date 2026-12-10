"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Gnb from "./Gnb";

/*
 * 페이지 전체 로딩·오류 화면 (app/loading.tsx · app/error.tsx).
 * 메인 화면(홈·프로젝트·성장·커넥션)에서는 GNB를 그대로 두고 가운데에 내용만, 온보딩·관리 화면은 GNB 없이
 */
const MENU_OF = [
  ["/projects", "Project"],
  ["/growth", "Growth"],
  ["/connection", "Connection"],
] as const;

function useMenu() {
  const path = usePathname();
  if (path.startsWith("/onboarding") || path.startsWith("/dev") || path.startsWith("/admin")) return null;
  return MENU_OF.find(([prefix]) => path.startsWith(prefix))?.[1] ?? "Home";
}

export function StatusScreen({ children }: { children: ReactNode }) {
  const menu = useMenu();
  return (
    <>
      {menu && <Gnb active={menu} />}
      <main className="flex min-h-[calc(100dvh-60px)] flex-col items-center justify-center gap-[16px] px-5 pt-[20px] pb-[80px] text-center break-keep">
        {children}
      </main>
    </>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="size-[28px] animate-spin rounded-full border-[3px] border-[rgba(41,44,45,0.1)] border-t-ink-sub"
    />
  );
}
