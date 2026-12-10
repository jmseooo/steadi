import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import AiChatLab from "./AiChatLab";
import { aiChatSampleNames } from "./actions";

// AI 대화 파일 시험 (로컬 개발 전용, 배포에서는 404): conversations.json 고르기 → 파서로 읽기 → 대화 고르기 → raw_records 저장
// 실제 올리기 화면·분석 동의는 다현·제나와 정할 일 — 화면은 parseAiChatFile + saveAiChatConversations만 부르면 된다
export default async function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const [user, samples] = await Promise.all([getCurrentUser(), aiChatSampleNames()]);
  return <AiChatLab samples={samples} user={user ? { id: user.id.slice(0, 8), name: user.name } : null} />;
}
