import Image from "next/image";
import type { ReconnectAlert } from "@/lib/db/connections";

/*
 * 홈 맨 위 "다시 연결" 안내 띠 (디자인 확인 #5): 사용자가 노션에서 Steadi 연결을 해제하면
 * 서버가 연결 끊김(connections.status = 'error')으로 표시하고, 다시 연결할 때까지 여기 한 줄씩 보인다.
 * 다시 연결은 노션 허용 화면을 거쳐 홈으로 돌아오고, 연결이 정상이 되면 사라진다.
 * Profile > 서비스 연결 목록에도 같은 "연결 확인 필요 · 다시 연결"이 있다
 */
const ICON: Partial<Record<ReconnectAlert["service"], string>> = { notion: "/assets/icon-notion.png" };

export default function ReconnectBanner({ alerts }: { alerts: ReconnectAlert[] }) {
  if (alerts.length === 0) return null;
  return (
    <div className="flex flex-col gap-[10px]">
      {alerts.map((a) => (
        <div
          key={a.service}
          role="alert"
          className="flex items-center gap-[12px] rounded-[20px] border border-[rgba(255,74,101,0.25)] bg-white px-[22px] py-[14px] break-keep"
        >
          {ICON[a.service] && (
            <span className="relative size-[22px] shrink-0">
              <Image src={ICON[a.service]!} alt="" width={44} height={35} className="absolute top-0 -left-[11px] h-[35.2px] w-[44px] max-w-none" />
            </span>
          )}
          <p className="min-w-0 flex-1 text-[15px] leading-[21px] font-semibold text-ink-sub">
            {a.name} 연결이 끊겨 새 기록을 가져오지 못하고 있어요
            <span className="ml-[8px] text-[13px] font-medium text-ink-muted max-sm:hidden">다시 연결하면 내일 아침부터 다시 정리해요</span>
          </p>
          <a
            href={a.href}
            className="flex h-[36px] shrink-0 items-center rounded-[10px] bg-ink px-[14px] text-[14px] leading-[19.6px] font-semibold text-white hover:scale-[1.03]"
          >
            다시 연결
          </a>
        </div>
      ))}
    </div>
  );
}
