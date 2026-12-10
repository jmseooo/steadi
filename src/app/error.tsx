"use client";

import Link from "next/link";
import { useEffect } from "react";
import EmptyState from "@/components/EmptyState";
import { StatusScreen } from "@/components/StatusScreen";

// 페이지를 그리다 오류가 나면 (DB를 못 읽음 등): 다시 시도 · 홈으로
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <StatusScreen>
      <EmptyState title="화면을 불러오지 못했어요" desc="잠시 뒤 다시 시도해 주세요. 계속 안 되면 새로고침해 주세요" />
      <div className="mt-[10px] flex gap-[10px]">
        <Link
          href="/"
          className="flex h-[42px] items-center rounded-[12px] bg-[rgba(41,44,45,0.08)] px-[18px] text-[14px] font-semibold text-ink-sub"
        >
          홈으로
        </Link>
        <button type="button" onClick={retry} className="h-[42px] rounded-[12px] bg-ink px-[18px] text-[14px] font-semibold text-white">
          다시 시도
        </button>
      </div>
    </StatusScreen>
  );
}
