import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import PhotoLab from "./PhotoLab";

// 사진 업로드 시험 (로컬 개발 전용, 배포에서는 404): 고르기 → 줄이기 → 내 폴더에 올리기 → 기록 저장 → 설명 고치기·지우기
// 실제 업로드 화면 위치는 다현과 정하는 중 — 화면은 src/lib/photos/upload.ts의 uploadPhoto만 부르면 된다
export default async function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const user = await getCurrentUser();
  return <PhotoLab user={user ? { id: user.id.slice(0, 8), name: user.name } : null} />;
}
