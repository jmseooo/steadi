"use server";

import { saveRawRecords } from "@/lib/records";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { loadRecords } from "../ai/lab-data";

// 온보딩 시험 페이지 전용 (로컬 개발만): 시험 기록을 로그인 사용자 권한으로 저장한다.
// 실제 서비스에서는 이 자리에 카톡 업로드(제나)·노션 연결이 들어온다.
// myName: 카톡 대화방 속 내 이름 (실제로는 업로드할 때 묻는다 — 다현 #3·제나 #4). 비우면 저장 안 함 → 단톡방에서 내 말을 못 찾는다
export async function uploadSample(sample: string, myName: string) {
  if (process.env.NODE_ENV !== "development") throw new Error("개발 전용");
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, message: "로그인이 필요해요" };
  // 샘플의 id·projectId는 미리보기용이라 빼고 새 기록으로 저장
  const records = loadRecords({ sample }).map((r) => {
    const rest: Partial<typeof r> = { ...r };
    delete rest.id;
    delete rest.projectId;
    return rest as Omit<typeof r, "id" | "projectId">;
  });
  const result = await saveRawRecords(records);
  const rooms = [...new Set(records.filter((r) => r.source === "kakao").map((r) => r.sourceTitle))];
  if (myName.trim() && rooms.length) {
    const supabase = await createClient();
    const { error } = await supabase.from("consents").upsert(
      rooms.map((title) => ({ user_id: user.id, source: "kakao", source_title: title, my_name: myName.trim() })),
      { onConflict: "user_id,source,source_title" },
    );
    if (error) return { ok: false as const, message: `내 이름 저장 실패: ${error.message}` };
  }
  return { ok: true as const, ...result, rooms };
}
