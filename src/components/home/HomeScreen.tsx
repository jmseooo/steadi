import type { HomeData } from "@/lib/data";
import type { ReconnectAlert } from "@/lib/db/connections";
import Briefing, { BriefingEmpty } from "./Briefing";
import Changes from "./Changes";
import History from "./History";
import ReconnectBanner from "./ReconnectBanner";

// 홈 (Figma "홈 | 브리핑 받기 전" 100:2968): 오늘의 브리핑 아래 주요 변경 사항(730) · 스테디 히스토리(450)
export default function HomeScreen({ data, reconnect = [] }: { data: HomeData; reconnect?: ReconnectAlert[] }) {
  return (
    <main className="px-5 pt-[20px] pb-[83px]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-[34px]">
        <ReconnectBanner alerts={reconnect} />
        {data.briefings.length > 0 ? <Briefing items={data.briefings} name={data.name} /> : <BriefingEmpty name={data.name} />}
        <div className="flex flex-col gap-[34px] lg:flex-row lg:gap-[20px]">
          <Changes changes={data.changes} projects={data.projects} />
          <History history={data.history} projects={data.projects} />
        </div>
      </div>
    </main>
  );
}
