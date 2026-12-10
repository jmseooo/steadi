import Onboarding, { type OnboardingDebug, type OnboardingLive } from "@/components/onboarding/Onboarding";
import { getServiceConnections } from "@/lib/data";
import { dbSession } from "@/lib/db/session";

export const metadata = { title: "Steadi 시작하기" };

// 서비스 연결 화면(노션 허용 화면 등)에서 돌아올 곳
const BACK_TO = "/onboarding?step=service";

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const params = (await searchParams) as Record<string, string | undefined>;
  // 개발 모드에서만 ?step= 등으로 원하는 화면을 바로 연다
  const debug: OnboardingDebug = process.env.NODE_ENV === "production" ? {} : params;

  // 로그인했으면 실제 연결 흐름(서비스 연결 → AI 프로젝트 묶기 → 목표 대화), 아니면 전시 시연 그대로
  let live: OnboardingLive | undefined;
  if (await dbSession()) {
    const notion = params.notion;
    live = {
      services: await getServiceConnections(BACK_TO),
      // 노션 연결에서 돌아왔으면 결과를 서비스 목록 화면에 한 줄로 알려 준다
      notice:
        notion === "ok"
          ? { ok: true, text: `노션 페이지 ${params.pages ?? 0}개에서 기록 ${params.saved ?? 0}개를 가져왔어요.` }
          : notion === "cancel"
            ? { ok: false, text: "노션 연결을 취소했어요." }
            : notion === "error"
              ? { ok: false, text: "노션 연결에 실패했어요. 잠시 뒤 다시 시도해 주세요." }
              : undefined,
      // 연결 화면에서 돌아오면 서비스 목록부터 다시 보여 준다
      step: params.step === "service" || notion ? "service" : undefined,
    };
  }
  return <Onboarding debug={debug} live={live} />;
}
