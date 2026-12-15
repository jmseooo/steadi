"use client";

import { useEffect, useState } from "react";

/*
 * 서비스를 연결하고 돌아왔을 때 맨 위 안내 (디자인 확인 #5 "내일 아침에 정리돼요").
 * AI 정리는 새벽에 하루 한 번이라 연결 직후엔 화면이 그대로다 → 받은 양과 "내일 아침까지 정리" 를 알려 준다.
 * 노션 허용 화면에서 돌아오면 주소에 ?notion=ok&pages=3&saved=120 이 붙는다 (api/notion/callback).
 * 한 번 보여 주고 주소에서 지운다 (새로고침해도 다시 안 뜨게). 온보딩은 자기 화면에서 따로 보여 준다. GNB 안에 있다
 */
type Notice = { text: string; error?: true };

function readNotice(params: URLSearchParams): Notice | null {
  const result = params.get("notion");
  if (result === "ok") {
    const pages = Number(params.get("pages") ?? 0);
    const saved = Number(params.get("saved") ?? 0);
    return {
      text:
        saved > 0
          ? `노션 페이지 ${pages}개에서 기록 ${saved}개를 받았어요. 내일 아침까지 경험으로 정리해 둘게요`
          : `노션 페이지 ${pages}개를 연결했어요. 새 기록이 생기면 다음 날 아침에 정리해 둘게요`,
    };
  }
  if (result === "cancel") return { text: "노션 연결을 취소했어요" };
  if (result === "error") return { text: "노션을 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요", error: true };
  return null;
}

export default function SyncNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const found = readNotice(url.searchParams);
    if (!found) return;
    for (const k of ["notion", "pages", "saved", "reason"]) url.searchParams.delete(k);
    // 첫 인자는 null: Next의 상태(__NA)를 넘기면 Next가 자기 변경으로 보고 라우터 주소를 안 바꾼다 (router.refresh 때 안내가 다시 뜰 수 있음)
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    // 주소를 읽은 결과를 한 번 화면에 옮긴다 (외부 값 동기화)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice(found);
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, []);

  if (!notice) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[78px] z-50 flex justify-center px-5">
      <button
        type="button"
        role="status"
        onClick={() => setNotice(null)}
        className={`pointer-events-auto max-w-[640px] rounded-[16px] bg-white px-[22px] py-[13px] text-center text-[14px] leading-[20px] font-semibold break-keep shadow-[0_4px_30px_rgba(0,0,0,0.1)] ${
          notice.error ? "text-[#ff4a65]" : "text-ink-sub"
        }`}
      >
        {notice.text}
      </button>
    </div>
  );
}
