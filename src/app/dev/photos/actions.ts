"use server";

import { createClient, getCurrentUser } from "@/lib/supabase/server";

export type LabPhoto = { id: string; title: string; text: string; at: string; path: string; analyzed: boolean };

// 사진 시험 페이지 전용 (로컬 개발만): 내 사진 기록 최근 50개. 실제 화면은 데이터 함수(src/lib/data.ts)로 읽는다
export async function listMyPhotos(): Promise<{ ok: true; photos: LabPhoto[] } | { ok: false; message: string }> {
  if (process.env.NODE_ENV !== "development") throw new Error("개발 전용");
  if (!(await getCurrentUser())) return { ok: false, message: "로그인이 필요해요" };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("raw_records")
    .select("id, source_title, text, at, media_path, analyzed_at")
    .eq("source", "photo")
    .not("media_path", "is", null)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return { ok: false, message: error.message };
  return {
    ok: true,
    photos: data.map((r) => ({ id: r.id, title: r.source_title, text: r.text, at: r.at, path: r.media_path!, analyzed: !!r.analyzed_at })),
  };
}
