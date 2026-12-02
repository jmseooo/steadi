import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { sampleNames } from "../ai/lab-data";
import OnboardingLab from "./OnboardingLab";

// 온보딩 시험: 실제 온보딩 서버 액션(묶기 → 목표 대화 → 첫 정리)을 화면 버튼으로 차례로 부른다 (로컬 개발 전용, 배포에서는 404)
// 다현이 온보딩 화면에 AI를 연결할 때 본보기 (src/lib/onboarding/actions.ts)
export default async function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const user = await getCurrentUser();
  return (
    <OnboardingLab
      samples={sampleNames()}
      user={user ? { id: user.id.slice(0, 8), name: user.name } : null}
    />
  );
}
